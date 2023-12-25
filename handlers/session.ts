import type { FastifyReply, FastifyRequest } from 'fastify';
import { authLinksModel, usersModel } from '../models/index.js';

import { randomUUID } from 'node:crypto';
import { useUser } from '../hooks.js';
import { ReuseSessionSchema } from '../schemas/user.js';
import { throwError } from '../utils/error.js';

interface IUseSession {
	Body: {
		code: string;
	};
}

async function getSessionHandler(request: FastifyRequest, reply: FastifyReply) {
	const user = await useUser(request);

	reply.send({
		error: false,
		user,
	});
}

async function useSessionHandler(
	request: FastifyRequest<IUseSession>,
	reply: FastifyReply,
) {
	if (await useUser(request)) {
		return throwError(reply, 401);
	}

	const { error } = ReuseSessionSchema.validate(request.body);

	if (error) {
		return throwError(reply, 400, error.message);
	}

	const { code } = request.body;

	const authLink = await authLinksModel.findOne({
		code,
	});

	if (!authLink) {
		return throwError(reply, 404, 'Код авторизации не найден');
	}

	const { email } = authLink;

	const user = await usersModel.findOne({
		email,
	});

	if (!user) {
		reply.send({
			error: false,
			sessionId: null,
		});

		return;
	}

	const sessionId = randomUUID();

	user.sessionId = sessionId;

	await Promise.all([
		user.save(), //
		authLinksModel.deleteMany({
			email,
		}),
	]);

	reply.send({
		error: false,
		sessionId: reply.signCookie(sessionId),
	});
}

export const session = {
	getSessionHandler,
	useSessionHandler,
};
