import type { FastifyReply, FastifyRequest } from 'fastify';

import { STORY_PUBLIC } from '../../constants.js';
import { useUser } from '../../hooks.js';
import { storiesModel, type IStorySchema } from '../../models/index.js';
import { progressModel } from '../../models/progresses.js';
import { throwError } from '../../utils/error.js';
import { loadUsers } from '../../utils/loadUsers.js';

export async function storiesHandler(
	request: FastifyRequest<{
		Querystring: {
			type: 'liked' | 'viewed' | 'created' | 'moderated';
		};
	}>,
	reply: FastifyReply,
): Promise<void> {
	const user = await useUser(request);

	if (!user) {
		return throwError(reply, 401);
	}

	const adminUser = user?.role === 'admin' || user?.role === 'moderator';

	let stories: IStorySchema[];
	let progresses;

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
		case 'viewed':
			progresses = await progressModel
				.find({
					status: {
						$in: ['archived', 'current'],
					},
					readerId: user.userId,
				})
				.select({
					_id: 0,
				})
				.lean();

			stories = await storiesModel
				.find({
					storyId: {
						$in: progresses.map(({ storyId }) => storyId),
					},
				})
				.select(STORY_PUBLIC)
				.lean();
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
