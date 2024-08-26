import type { FastifyReply, FastifyRequest } from 'fastify';
import { authLinksModel, usersModel } from '../models/index.js';

import { randomUUID } from 'node:crypto';
import type { ValidationError } from 'yup';
import { useUser } from '../hooks.js';
import { reuseSessionSchema } from '../schemas/session.js';
import { throwError } from '../utils/error.js';

interface IBodyCode {
	Body: {
		code: string;
	};
}

async function getSessionHandler(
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

async function useSessionHandler(
	request: FastifyRequest<IBodyCode>,
	reply: FastifyReply,
): Promise<void> {
	if (await useUser(request)) {
		return throwError(reply, 401, 'У вас уже есть сессия');
	}

	try {
		await reuseSessionSchema.validate(request.body);
	} catch (error) {
		return throwError(reply, 400, (error as ValidationError).errors[0]);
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
			message: {
				sessionId: null,
			},
		});

		return;
	}

	const sessionId = randomUUID();

	user.sessionId = sessionId;

	await Promise.all([
		user.save(),
		authLinksModel.deleteMany({
			email,
		}),
	]);

	reply.send({
		error: false,
		message: {
			sessionId: reply.signCookie(sessionId),
		},
	});
}

export const session = {
	getSessionHandler,
	useSessionHandler,
};
