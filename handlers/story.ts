import type { FastifyReply, FastifyRequest } from 'fastify';

import { useStory, useUser } from '../hooks.js';

async function likeHandler(
	request: FastifyRequest<{
		Params: {
			id: string;
		};
	}>,
	reply: FastifyReply
) {
	const user = await useUser(request);

	if (!user) {
		reply.code(401).send({
			success: false,
		});

		return;
	}

	const story = await useStory(request);

	if (!story) {
		reply.code(404).send({
			success: false,
			message: 'История не найдена',
		});

		return;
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
		success: true,
		liked: !liked,
	});
}

export const story = {
	likeHandler,
};
