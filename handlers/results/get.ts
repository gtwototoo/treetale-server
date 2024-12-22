import type { FastifyReply, FastifyRequest } from 'fastify';

import { progressModel } from '../../models/progresses.js';
import { storiesModel } from '../../models/stories.js';
import { throwError } from '../../utils/error.js';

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
			endFrame: 1,
			storyId: 1,
			version: 1,
			choices: 1,
			updated: 1,
		})
		.lean();
};

export async function getHandler(
	request: FastifyRequest<ParamsResultId>,
	reply: FastifyReply,
): Promise<void> {
	const { resultId } = request.params;
	const { endFrame, storyId, version, updated, choices } =
		(await getProgress(resultId)) || {};

	if (!endFrame || !resultId) {
		return throwError(reply, 404, 'Результаты не найдены');
	}

	const stories = await storiesModel
		.find({
			storyId,
		})
		.select({ ...STORY_PUBLIC, vars: 1 })
		.lean();

	const currentStory = stories.find(({ status }) => status === 'current');
	const archivedStory = stories.find(
		(story) => story.status === 'archived' && story.version === version,
	);

	if (!currentStory && !archivedStory) {
		return throwError(reply, 404, 'История не найдена');
	}

	const displayedStory = archivedStory! || currentStory!;

	reply.send({
		error: false,
		message: {
			archived: !currentStory,
			author: await getAuthor(displayedStory.userId),
			progress: {
				resultId,
				endFrame,
				version,
				updated,
				choicesCount: choices?.length,
			},
			story: displayedStory,
		},
	});
}
