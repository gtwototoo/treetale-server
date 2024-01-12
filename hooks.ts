import { storiesModel, usersModel } from './models/index.js';

import type { FastifyRequest } from 'fastify';

export async function useUser(request: FastifyRequest) {
	const { sessionId } = request.cookies;

	if (!sessionId) {
		return null;
	}

	const { valid, value } = request.unsignCookie(sessionId);

	if (!valid) {
		return null;
	}

	const user = await usersModel
		.findOne({
			sessionId: value,
		})
		.select({
			_id: 0,
			sessionId: 0,
		});

	return user;
}

export async function useStory(
	request: FastifyRequest<{
		Params: {
			id: string;
		};
	}>,
) {
	const story = await storiesModel.findOne({
		storyId: request.params.id,
	});

	return story;
}
