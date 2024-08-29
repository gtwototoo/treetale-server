import type { FastifyReply, FastifyRequest } from 'fastify';
import { useUser } from '../../hooks.js';

import { progressModel, type IProgressData } from '../../models/progresses.js';
import { storiesModel } from '../../models/stories.js';
import { throwError } from '../../utils/error.js';

import find from 'lodash/find.js';
import { USER_PUBLIC } from '../../constants.js';
import { type IProgress } from '../../models/progresses.js';
import {
	type IStoryFrame,
	type IStoryFramePublic,
	type IStorySchema,
} from '../../models/stories.js';
import { usersModel, type IUserPublic } from '../../models/users.js';

interface ParamsStoryId {
	Params: {
		storyId: string;
	};
}

const availableFrames = (
	frames: IStoryFrame[],
	progressStages: IProgress[],
) => {
	const frame = find(frames, { frameId: frames[0].frameId });

	if (!frame) {
		return [];
	}

	const { frameId, text, choices, imageUrl, soundUrl } = frame;
	const available: IStoryFramePublic[] = [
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
	progressStages: IProgress[],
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

export async function getHandler(
	request: FastifyRequest<ParamsStoryId>,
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
