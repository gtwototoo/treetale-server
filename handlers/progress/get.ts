import type { FastifyReply, FastifyRequest } from 'fastify';
import { useUser } from '../../hooks.js';

import { progressModel } from '../../models/progresses.js';
import { storiesModel } from '../../models/stories.js';
import { throwError } from '../../utils/error.js';

import find from 'lodash/find.js';
import { STORY_PUBLIC, USER_PUBLIC } from '../../constants.js';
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
	currentVersion: string,
	progressStages: IProgress[],
	progressVersion: string,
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
		currentVersion,
		progressVersion,
		updated,
		story: info,
		frames: availableFrames(frames, progressStages),
		progress: progressStages,
	};
};

const getProgress = async (storyId: string, userId?: number) => {
	if (!userId) {
		return null;
	}

	return await progressModel
		.findOne({
			readerId: userId,
			storyId,
		})
		.select({
			_id: 0,
		})
		.lean();
};

export async function getHandler(
	request: FastifyRequest<ParamsStoryId>,
	reply: FastifyReply,
): Promise<void> {
	const { storyId } = request.params;
	const user = await useUser(request);

	let progress = await getProgress(storyId, user?.userId);

	const stories = await storiesModel
		.find({
			storyId,
		})
		.select({ ...STORY_PUBLIC, vars: 1, frames: 1 })
		.lean();

	const currentStory = stories.find(({ status }) => status === 'current');
	const archivedStory = stories.find(
		({ status, version }) =>
			status === 'archived' && version === progress?.version,
	);

	if (!archivedStory && progress?.archived) {
		progress = null;
	}

	if (!(currentStory || archivedStory)) {
		return throwError(reply, 404, 'История не найдена');
	}

	const displayedStory = archivedStory! || currentStory!;
	const currentVersion = currentStory?.version || 'Архив';

	reply.send({
		error: false,
		message: await readingInfo(
			displayedStory,
			currentVersion,
			progress?.choices || [],
			progress?.version || currentVersion,
			progress?.updated || Date.now(),
		),
	});
}
