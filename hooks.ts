import type { FastifyRequest } from 'fastify';

import { usersModel } from './models/index.js';

export async function useUser(request: FastifyRequest) {
	const { sessionId } = request.cookies;

	if (!sessionId) {
		return;
	}

	const unsign = request.unsignCookie(sessionId);

	if (!unsign.valid) {
		return;
	}

	const user = await usersModel.findOne({
		sessionId,
	});

	return user;
}
