import type { FastifyRequest } from 'fastify';

import { usersModel } from './models/index.js';

export async function useUser(request: FastifyRequest) {
	const { sessionId } = request.cookies;

	if (!sessionId) {
		return;
	}

	const { valid, value } = request.unsignCookie(sessionId);

	if (!valid) {
		return;
	}

	const user = await usersModel
		.findOne({
			sessionId: value,
		})
		.select({
			sessionId: 0,
		});

	return user;
}
