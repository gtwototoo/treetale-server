import type { FastifyReply, FastifyRequest } from 'fastify';
import { useUser } from '../../hooks.js';
import { throwError } from '../../utils/error.js';

interface ParamsUserId {
	Params: {
		userId: string;
	};
}

export async function unsubscribeHandler(
	request: FastifyRequest<ParamsUserId>,
	reply: FastifyReply,
): Promise<void> {
	const user = await useUser(request);

	if (!user) {
		return throwError(reply, 401);
	}

	const userId = +request.params.userId;
	const idKey = user.subscriptions.indexOf(userId);

	if (idKey === -1) {
		return throwError(reply, 400, 'Вы не подписаны на этого пользователя');
	}

	user.subscriptions.splice(idKey, 1);

	await user.save();

	reply.send({
		error: false,
	});
}
