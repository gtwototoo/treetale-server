import type { FastifyReply, FastifyRequest } from 'fastify';
import { useStory, useUser } from '../hooks.js';

import type { ValidationError } from 'yup';
import {
	progressModel,
	type IProgress,
	type IProgressData,
} from '../models/progresses.js';
import {
	type IStoryFrame,
	type IStoryFrameChoice,
	type IStorySchema,
} from '../models/stories.js';
import { usersModel } from '../models/users.js';
import { progressSchema } from '../schemas/progress.js';
import { throwError } from '../utils/error.js';
import { getChoiceFromId, getFrameFromId } from '../utils/index.js';

interface IParamId {
	Params: {
		id: string;
	};
}

interface IUpdateOrCreate extends IParamId {
	Body: {
		choiceId: number;
	};
}

async function updateOrCreateHandler(
	request: FastifyRequest<IUpdateOrCreate>,
	reply: FastifyReply,
) {
	const user = await useUser(request);

	if (!user) {
		return throwError(reply, 401);
	}

	try {
		await progressSchema.validate(request.query);
	} catch (error) {
		return throwError(reply, 400, (error as ValidationError).errors[0]);
	}

	const { choiceId } = request.body;

	const story = await useStory(request);

	if (!story) {
		return throwError(reply, 404, 'История не найдена');
	}

	const progressInfo = {
		readerId: user.userId,
		storyId: story.storyId,
		version: story.version,
	};

	const progress = await progressModel.findOne(progressInfo);

	if (!progress) {
		const choice = getChoiceFromId(story.frames[0], choiceId);

		if (!choice?.frameId) {
			return throwError(reply, 401, 'У варианта выбора отсутствует блок');
		}

		const progressStages: Array<IProgress> = [
			{
				frameId: story.frames[0].frameId,
				choiceId,
				nextFrameId: choice.frameId,
			},
		];

		await progressModel.create({
			...progressInfo,
			choices: progressStages,
		});
	} else {
		const progressStages: Array<IProgress> = progress.toObject().choices;

		const frame = getFrameFromId(
			story.frames,
			progressStages[progressStages.length - 1].nextFrameId,
		);

		if (!frame) {
			return throwError(
				reply,
				401,
				'Блок в последнем варианте выбора не найден',
			);
		}

		const choice = getChoiceFromId(frame, choiceId);

		if (!choice?.frameId) {
			return throwError(reply, 401, 'У варианта выбора отсутствует блок');
		}

		await progressModel.updateOne(progressInfo, {
			$push: {
				choices: {
					frameId: frame.frameId,
					choiceId,
					nextFrameId: choice.frameId,
				},
			},
		});
	}

	reply.send({
		error: false,
	});
}

interface IAvailableFrame {
	frameId: number;
	text: string | null;
	choices: Array<IStoryFrameChoice>;
	imageUrl: string | null;
}

const availableFrames = (
	frames: Array<IStoryFrame>,
	progressStages: Array<IProgress>,
) => {
	const frame = getFrameFromId(frames, frames[0].frameId);

	if (!frame) {
		return [];
	}

	const { frameId, text, choices, imageUrl } = frame;
	const available: Array<IAvailableFrame> = [
		{ frameId, text, choices, imageUrl },
	];

	for (const stage of progressStages) {
		const frame = getFrameFromId(frames, stage.nextFrameId);

		if (!frame) continue;

		const { frameId, text, choices, imageUrl } = frame;

		available.push({
			frameId,
			text,
			choices,
			imageUrl,
		});
	}

	return available;
};

const readingInfo = async (
	story: IStorySchema,
	progressStages: Array<IProgress>,
) => {
	const { frames, ...info } = story;

	const author = await usersModel
		.findOne({
			userId: story.userId,
		})
		.select({
			_id: 0,
			sessionId: 0,
		})
		.lean();

	return {
		story: { ...info, author },
		frames: availableFrames(frames, progressStages),
		progress: progressStages,
	};
};

async function getHandler(
	request: FastifyRequest<IParamId>,
	reply: FastifyReply,
) {
	const user = await useUser(request);
	const story = await useStory(request); // тут должен быть еще published!!!

	if (!story) {
		return throwError(reply, 404, 'История не найдена');
	}

	let progress: IProgressData | null = null;

	if (user) {
		progress = await progressModel
			.findOne({
				readerId: user.userId,
				storyId: story.storyId,
			})
			.select({
				_id: 0,
			})
			.lean();
	}

	return await readingInfo(story.toObject(), progress?.choices || []);
}

export const progress = {
	updateOrCreateHandler,
	getHandler,
};
