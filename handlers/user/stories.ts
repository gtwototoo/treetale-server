import type { FastifyReply, FastifyRequest } from 'fastify';

import find from 'lodash/find.js';
import { STORY_PUBLIC } from '../../constants.js';
import { useUser } from '../../hooks.js';
import { storiesModel, type IStorySchema } from '../../models/index.js';
import { progressModel, type IProgressData } from '../../models/progresses.js';
import { throwError } from '../../utils/error.js';
import { loadUsers } from '../../utils/loadUsers.js';

export async function storiesHandler(
	request: FastifyRequest<{
		Querystring: {
			type: 'liked' | 'saved' | 'created' | 'moderated';
		};
	}>,
	reply: FastifyReply,
): Promise<void> {
	const user = await useUser(request);

	if (!user) {
		return throwError(reply, 401);
	}

	const adminUser = user?.role === 'admin' || user?.role === 'moderator';

	let stories: IStorySchema[] = [];
	let initStories: IStorySchema[] = [];
	let progresses: IProgressData[] = [];

	switch (request.query.type) {
		case 'moderated':
			if (!adminUser) {
				return;
			}

			stories = await storiesModel
				.find({ status: 'review' })
				.select(STORY_PUBLIC)
				.sort({
					created: 'desc',
				})
				.lean();
			break;
		case 'liked':
			stories = await storiesModel
				.find({
					status: 'published',
					likes: {
						$in: [user.userId],
					},
				})
				.select(STORY_PUBLIC)
				.lean();
			break;
		case 'saved':
			progresses = await progressModel
				.find({
					readerId: user.userId,
					endFrame: null,
				})
				.select({
					_id: 0,
				})
				.lean();

			initStories = await storiesModel
				.find({
					status: {
						$in: ['archived', 'published'],
					},
					storyId: {
						$in: progresses.map(({ storyId }) => storyId),
					},
				})
				.select(STORY_PUBLIC)
				.lean();

			for (const progress of progresses) {
				const { storyId, version } = progress;
				const story = find(initStories, { storyId, version });

				if (story) {
					stories.push(story);
				}
			}
			break;
		default:
			stories = await storiesModel
				.find({
					userId: user.userId,
					status: { $nin: ['archived', 'current'] },
				})
				.select(STORY_PUBLIC)
				.sort({
					created: 'desc',
				})
				.lean();
			break;
	}

	reply.send({
		error: false,
		message: {
			stories,
			authors: await loadUsers(stories),
		},
	});
}
