import type { FastifyReply, FastifyRequest } from 'fastify';
import { useUser } from '../../hooks.js';
import { throwError } from '../../utils/error.js';

interface ParamsUserId {
	Params: {
		userId: string;
	};
}

export async function subscribeHandler(
	request: FastifyRequest<ParamsUserId>,
	reply: FastifyReply,
): Promise<void> {
	const user = await useUser(request);

	if (!user) {
		return throwError(reply, 401);
	}

	const userId = +request.params.userId;

	if (user.subscriptions.includes(userId)) {
		return throwError(reply, 400, 'Вы уже подписаны на этого пользователя');
	}

	user.subscriptions.push(userId);

	await user.save();

	reply.send({
		error: false,
	});
}
