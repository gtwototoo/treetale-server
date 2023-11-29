import type { FastifyReply } from 'fastify';

export function throwError(
	reply: FastifyReply,
	code: number,
	message?: string,
) {
	reply.code(code).send({
		error: true,
		message,
	});

	return;
}
