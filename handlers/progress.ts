import type { FastifyReply, FastifyRequest } from 'fastify';
import { useUser } from '../hooks.js';

import find from 'lodash/find.js';
import last from 'lodash/last.js';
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
): Promise<void> {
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

	const progress = await progressModel.findOne(progressInfo).lean();

	if (!progress) {
		const currentFrame = story.frames[0];
		const currentChoice = find(currentFrame.choices, { choiceId });

		if (!currentChoice?.frameId) {
			return throwError(reply, 401, 'У варианта выбора отсутствует блок');
		}

		const progressStages: Array<IProgress> = [
			{
				frameId: currentFrame.frameId,
				choiceId,
				nextFrameId: currentChoice.frameId,
			},
		];

		await progressModel.create({
			...progressInfo,
			choices: progressStages,
		});
	} else {
		const progressStages: Array<IProgress> = progress.choices;
		const currentFrame = find(story.frames, {
			frameId: last(progressStages)?.nextFrameId,
		});

		if (!currentFrame) {
			return throwError(
				reply,
				401,
				'Блок в последнем варианте выбора не найден',
			);
		}

		const currentChoice = find(currentFrame.choices, { choiceId });

		if (!currentChoice?.frameId) {
			return throwError(reply, 401, 'У варианта выбора отсутствует блок');
		}

		await progressModel.updateOne(progressInfo, {
			updated: Date.now(),
			$push: {
				choices: {
					frameId: currentFrame.frameId,
					choiceId,
					nextFrameId: currentChoice.frameId,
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
	const frame = find(frames, { frameId: frames[0].frameId });

	if (!frame) {
		return [];
	}

	const { frameId, text, choices, imageUrl, soundUrl } = frame;
	const available: Array<IStoryFramePublic> = [
		{ frameId, text, choices, imageUrl, soundUrl },
	];

	for (const stage of progressStages) {
		const frame = find(frames, { frameId: stage.nextFrameId });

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
	version: string,
	updated: number,
) => {
	const { frames, ...info } = story;

	const author: IUserPublic | null = await usersModel
		.findOne({
			userId: story.userId,
		})
		.select(USER_PUBLIC)
		.lean();

	const subscribersCount = await usersModel.countDocuments({
		subscriptions: {
			$in: [story.userId],
		},
	});

	return {
		author: { ...author, subscribersCount },
		version,
		updated,
		story: info,
		frames: availableFrames(frames, progressStages),
		progress: progressStages,
	};
};

async function deleteHandler(
	request: FastifyRequest<IParamsStoryId>,
	reply: FastifyReply,
): Promise<void> {
	const { storyId } = request.params;
	const user = await useUser(request);

	if (!user) {
		return throwError(reply, 401);
	}

	const progressInfo = {
		readerId: user.userId,
		storyId,
	};

	const story = await progressModel.findOne(progressInfo);

	if (!story) {
		return throwError(reply, 404, 'История не найдена');
	}

	await story.deleteOne();

	reply.send({
		error: false,
	});
}

async function getHandler(
	request: FastifyRequest<IParamsStoryId>,
	reply: FastifyReply,
): Promise<void> {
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

	reply.send({
		error: false,
		message: await readingInfo(
			story,
			progress?.choices || [],
			progress?.version || story.version,
			progress?.updated || Date.now(),
		),
	});
}

export const progress = {
	updateOrCreateHandler,
	getHandler,
	deleteHandler,
};
