import type { FastifyReply, FastifyRequest } from 'fastify';
import Joi from 'joi';
import { randomUUID } from 'node:crypto';

import { AUTH_LINKS_CODE_LENGTH } from '../constants.js';
import { useUser } from '../hooks.js';
import { authLinksModel, usersModel } from '../models/index.js';

async function getSessionHandler(request: FastifyRequest, reply: FastifyReply) {
	const user = await useUser(request);

	reply.send({
		success: true,
		user,
	});
}

const reuseSessionSchema = Joi.object({
	code: Joi.string().length(AUTH_LINKS_CODE_LENGTH).required(),
}).required();

async function reuseSessionHandler(
	request: FastifyRequest<{
		Body: {
			code: string;
		};
	}>,
	reply: FastifyReply
) {
	if (await useUser(request)) {
		reply.code(401).send({
			success: false,
		});

		return;
	}

	const { error } = reuseSessionSchema.validate(request.body);

	if (error) {
		reply.code(400).send({
			success: false,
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
			success: false,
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
			success: true,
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
		success: true,
		sessionId: reply.signCookie(sessionId),
	});
}

export const session = {
	getSessionHandler,
	reuseSessionHandler,
};
