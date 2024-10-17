import type { FastifyReply, FastifyRequest } from 'fastify';

import { progressModel } from '../../models/progresses.js';
import { storiesModel } from '../../models/stories.js';
import { throwError } from '../../utils/error.js';

import omit from 'lodash/omit.js';
import { STORY_PUBLIC, USER_PUBLIC } from '../../constants.js';
import { usersModel, type IUserPublic } from '../../models/users.js';

interface ParamsResultId {
	Params: {
		resultId: string;
	};
}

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

const getProgress = async (resultId: string) => {
	return await progressModel
		.findOne({
			resultId,
		})
		.select({
			_id: 0,
		})
		.lean();
};

export async function getHandler(
	request: FastifyRequest<ParamsResultId>,
	reply: FastifyReply,
): Promise<void> {
	const { resultId } = request.params;
	const progress = await getProgress(resultId);

	if (!progress || !progress.endFrame || !progress.resultId) {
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

	if (!(currentStory || archivedStory)) {
		return throwError(reply, 404, 'История не найдена');
	}

	const displayedStory = archivedStory! || currentStory!;
	const currentVersion = currentStory?.version || 'Архив';

	reply.send({
		error: false,
		message: {
			resultId: progress.resultId,
			author: await getAuthor(displayedStory.userId),
			currentVersion,
			progressVersion: progress.version,
			updated: progress.updated,
			story: omit(displayedStory, 'frames'),
			endFrame: progress.endFrame,
			choicesCount: progress.choices.length,
		},
	});
}
