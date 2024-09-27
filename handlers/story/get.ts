import type { FastifyReply, FastifyRequest } from 'fastify';
import { useUser } from '../../hooks.js';
import { storiesModel } from '../../models/index.js';
import { throwError } from '../../utils/error.js';

interface ParamsStoryId {
	Params: {
		storyId: string;
	};
}

export async function getHandler(
	request: FastifyRequest<ParamsStoryId>,
	reply: FastifyReply,
): Promise<void> {
	interface StoryFilter {
		storyId: string;
		userId?: number;
	}

	const { storyId } = request.params;
	const user = await useUser(request);

	if (!user && process.env.TEST_STORY_ID !== storyId) {
		return throwError(reply, 401);
	}

	const filter: StoryFilter = {
		storyId,
	};

	const adminUser = user?.role === 'admin' || user?.role === 'moderator';

	if (user && !adminUser) {
		filter.userId = user.userId;
	}

	const story = await storiesModel.findOne(filter).lean();

	if (!story) {
		return throwError(reply, 404, 'История не найдена');
	}

	reply.send({
		error: false,
		message: {
			story,
		},
	});
}
