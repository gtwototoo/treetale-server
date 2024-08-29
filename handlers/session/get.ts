import type { FastifyReply, FastifyRequest } from 'fastify';
import { useUser } from '../../hooks.js';

export async function getHandler(
	request: FastifyRequest,
	reply: FastifyReply,
): Promise<void> {
	const user = await useUser(request);

	reply.send({
		error: false,
		message: {
			user,
		},
	});
}
