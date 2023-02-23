import type { FastifyReply, FastifyRequest } from 'fastify';
import Joi from 'joi';
import { randomUUID } from 'node:crypto';

import { AUTH_LINKS_CODE_LENGTH } from '../constants.js';
import { useUser } from '../hooks.js';
import { authLinksModel, usersModel } from '../models/index.js';

async function getSessionHandler(request: FastifyRequest, reply: FastifyReply) {
	const user = await useUser(request);

	reply.send({
		error: false,
		user,
	});
}

const ReuseSessionSchema = Joi.object({
	code: Joi.string().length(AUTH_LINKS_CODE_LENGTH).required(),
}).required();

async function useSessionHandler(
	request: FastifyRequest<{
		Body: {
			code: string;
		};
	}>,
	reply: FastifyReply
) {
	if (await useUser(request)) {
		reply.code(401).send({
			error: true,
		});

		return;
	}

	const { error } = ReuseSessionSchema.validate(request.body);

	if (error) {
		reply.code(400).send({
			error: true,
			message: error.message,
		});

		return;
	}

	const { code } = request.body;

	const authLink = await authLinksModel.findOne({
		code,
	});

	if (!authLink) {
		reply.code(404).send({
			error: true,
			message: 'Код авторизации не найден',
		});

		return;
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
