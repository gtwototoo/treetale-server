import type { FastifyReply, FastifyRequest } from 'fastify';

import { STORIES_MAX_DRAFTS } from '../constants.js';
import { useStory, useUser } from '../hooks.js';
import { storiesModel } from '../models/index.js';

async function createHandler(request: FastifyRequest, reply: FastifyReply) {
	const user = await useUser(request);

	if (!user) {
		reply.code(401).send({
			success: false,
		});

		return;
	}

	const { userId } = user;

	const storiesLength = await storiesModel.countDocuments({
		userId,
		draft: true,
	});

	if (storiesLength >= STORIES_MAX_DRAFTS) {
		reply.code(403).send({
			success: false,
			message: 'Превышено количество черновиков',
		});

		return;
	}

	const storyId = (await storiesModel.countDocuments()) + 1;

	await storiesModel.create({
		storyId,
		userId,
		frames: [
			{
				frameId: 1,
			},
		],
	});

	reply.code(201).send({
		success: true,
		storyId,
	});
}

async function deleteHandler(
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

	if (story) {
		await story.delete();
	}

	reply.send({
		success: true,
	});
}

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
	createHandler,
	deleteHandler,
	likeHandler,
};
