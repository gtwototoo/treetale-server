import type { FastifyReply, FastifyRequest } from 'fastify';
import { useUser } from '../../hooks.js';
import { storiesModel } from '../../models/index.js';
import { throwError } from '../../utils/error.js';

interface ParamsStoryId {
	Params: {
		storyId: string;
	};
}

export async function likeHandler(
	request: FastifyRequest<ParamsStoryId>,
	reply: FastifyReply,
): Promise<void> {
	const { storyId } = request.params;
	const user = await useUser(request);

	if (!user) {
		return throwError(reply, 401);
	}

	const story = await storiesModel.findOne({
		storyId,
	});

	if (!story) {
		return throwError(reply, 404, 'История не найдена');
	}

	const { userId } = user;

	const liked = story.likes.some((id) => id === userId);

	if (liked) {
		story.likes = story.likes.filter((id) => id !== userId);
	} else {
		story.likes.push(userId);
	}

	await story.save();

	reply.send({
		error: false,
		message: {
			liked: !liked,
		},
	});
}
