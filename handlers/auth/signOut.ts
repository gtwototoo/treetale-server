import type { FastifyReply, FastifyRequest } from 'fastify';
import { COOKIE_OPTIONS } from '../../constants.js';
import { useUser } from '../../hooks.js';
import { throwError } from '../../utils/error.js';

export async function signOutHandler(
	request: FastifyRequest,
	reply: FastifyReply,
) {
	const user = await useUser(request);

	if (!user) {
		return throwError(reply, 401);
	}

	user.sessionId = null;

	await user.save();

	reply.clearCookie('sessionId', COOKIE_OPTIONS).send({
		error: false,
	});
}
