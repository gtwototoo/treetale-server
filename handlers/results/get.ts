import type { FastifyReply, FastifyRequest } from 'fastify';

import { progressModel } from '../../models/progresses.js';
import { storiesModel } from '../../models/stories.js';
import { throwError } from '../../utils/error.js';

import find from 'lodash/find.js';
import last from 'lodash/last.js';
import omit from 'lodash/omit.js';
import { STORY_PUBLIC, USER_PUBLIC } from '../../constants.js';
import { type IProgress } from '../../models/progresses.js';
import { type IStoryFrame } from '../../models/stories.js';
import { usersModel, type IUserPublic } from '../../models/users.js';

interface ParamsProgressId {
	Params: {
		progressId: string;
	};
}

const getEndFrame = (frames: IStoryFrame[], progressStages: IProgress[]) => {
	const lastFrameId = last(progressStages)?.nextFrameId;
	const frame = find(frames, { frameId: lastFrameId });

	if (!frame || frame?.choices.length) {
		return null;
	}

	return frame;
};

const getAuthor = async (userId: number) => {
	const author: IUserPublic | null = await usersModel
		.findOne({
			userId,
		})
		.select(USER_PUBLIC)
		.lean();

	const subscribersCount = await usersModel.countDocuments({
		subscriptions: {
			$in: [userId],
		},
	});

	return { ...author, subscribersCount };
};

const getProgress = async (progressId: string) => {
	if (!progressId) {
		return null;
	}

	return await progressModel
		.findOne({
			progressId,
		})
		.select({
			_id: 0,
		})
		.lean();
};

export async function getHandler(
	request: FastifyRequest<ParamsProgressId>,
	reply: FastifyReply,
): Promise<void> {
	const { progressId } = request.params;

	let progress = await getProgress(progressId);

	if (!progress) {
		return throwError(reply, 404, 'Результаты не найдены');
	}

	const stories = await storiesModel
		.find({
			storyId: progress.storyId,
		})
		.select({ ...STORY_PUBLIC, vars: 1, frames: 1 })
		.lean();

	const currentStory = stories.find(({ status }) => status === 'current');
	const archivedStory = stories.find(
		({ status, version }) =>
			status === 'archived' && version === progress?.version,
	);

	if (!archivedStory && progress?.isArchived) {
		progress = null;
	}

	if (!(currentStory || archivedStory)) {
		return throwError(reply, 404, 'История не найдена');
	}

	const displayedStory = archivedStory! || currentStory!;
	const endFrame = getEndFrame(displayedStory.frames, progress?.choices || []);

	if (!endFrame) {
		return throwError(reply, 404, 'История не завершена');
	}

	const currentVersion = currentStory?.version || 'Архив';

	reply.send({
		error: false,
		message: {
			progressId: progress?.progressId || 0,
			author: await getAuthor(displayedStory.userId),
			currentVersion,
			progressVersion: progress?.version || currentVersion,
			updated: progress?.updated || Date.now(),
			story: omit(displayedStory, 'frames'),
			endFrame,
			choicesCount: progress?.choices.length || 0,
		},
	});
}
