import type { FastifyReply, FastifyRequest } from 'fastify';
import { useUser } from '../hooks.js';

import type { ValidationError } from 'yup';
import { USER_PUBLIC } from '../constants.js';
import {
	progressModel,
	type IProgress,
	type IProgressData,
} from '../models/progresses.js';
import {
	storiesModel,
	type IStoryFrame,
	type IStoryFramePublic,
	type IStorySchema,
} from '../models/stories.js';
import { usersModel, type IUserPublic } from '../models/users.js';
import { progressSchema } from '../schemas/progress.js';
import { throwError } from '../utils/error.js';
import { getChoiceFromId, getFrameFromId } from '../utils/index.js';

interface IParamsStoryId {
	Params: {
		storyId: string;
	};
}

interface IUpdateOrCreate extends IParamsStoryId {
	Body: {
		choiceId: number;
	};
}

async function updateOrCreateHandler(
	request: FastifyRequest<IUpdateOrCreate>,
	reply: FastifyReply,
) {
	const { storyId } = request.params;
	const user = await useUser(request);

	if (!user) {
		return throwError(reply, 401);
	}

	try {
		await progressSchema.validate(request.body);
	} catch (error) {
		return throwError(reply, 400, (error as ValidationError).errors[0]);
	}

	const { choiceId } = request.body;

	const story = await storiesModel.findOne({
		storyId,
	});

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

const availableFrames = (
	frames: Array<IStoryFrame>,
	progressStages: Array<IProgress>,
) => {
	const frame = getFrameFromId(frames, frames[0].frameId);

	if (!frame) {
		return [];
	}

	const { frameId, text, choices, imageUrl, soundUrl } = frame;
	const available: Array<IStoryFramePublic> = [
		{ frameId, text, choices, imageUrl, soundUrl },
	];

	for (const stage of progressStages) {
		const frame = getFrameFromId(frames, stage.nextFrameId);

		if (!frame) continue;

		const { frameId, text, choices, imageUrl, soundUrl } = frame;

		available.push({
			frameId,
			text,
			choices,
			imageUrl,
			soundUrl,
		});
	}

	return available;
};

const readingInfo = async (
	story: IStorySchema,
	progressStages: Array<IProgress>,
) => {
	const { frames, ...info } = story;

	const author: IUserPublic | null = await usersModel
		.findOne({
			userId: story.userId,
		})
		.select(USER_PUBLIC)
		.lean();

	return {
		author,
		story: info,
		frames: availableFrames(frames, progressStages),
		progress: progressStages,
	};
};

async function getHandler(
	request: FastifyRequest<IParamsStoryId>,
	reply: FastifyReply,
) {
	const { storyId } = request.params;
	const user = await useUser(request);
	const story = await storiesModel
		.findOne({
			storyId,
			status: 'published',
		})
		.select({
			_id: 0,
			zoom: 0,
			offset: 0,
			notes: 0,
		})
		.lean();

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

	return await readingInfo(story, progress?.choices || []);
}

export const progress = {
	updateOrCreateHandler,
	getHandler,
};
