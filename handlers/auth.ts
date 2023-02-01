import { stripIndent } from 'common-tags';
import type { FastifyReply, FastifyRequest } from 'fastify';
import Joi from 'joi';
import { nanoid } from 'nanoid';
import { randomUUID } from 'node:crypto';

import { unisenderGo } from '../classes/index.js';
import { AUTH_LINKS_CODE_LENGTH, COOKIE_OPTIONS } from '../constants.js';
import { useUser } from '../hooks.js';
import { authLinksModel, usersModel } from '../models/index.js';

// TODO: improve validation
const signInSchema = Joi.object({
	value: Joi.string().required(),
}).required();

async function signInHandler(
	request: FastifyRequest<{
		Body: {
			value: string;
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

	const { error } = signInSchema.validate(request.body);

	if (error) {
		reply.code(400).send({
			success: false,
			message: error.message,
		});

		return;
	}

	const { value } = request.body;

	const user = await usersModel.findOne({
		$or: [
			{
				nickname: value,
			},
			{
				email: value,
			},
		],
	});

	if (!user && !value.includes('@')) {
		reply.code(404).send({
			success: false,
			message: 'Пользователь не найден',
		});

		return;
	}

	const email = user ? user.email : value;
	const code = nanoid(AUTH_LINKS_CODE_LENGTH);

	await authLinksModel.create({
		email,
		code,
	});

	const authLink = `${process.env.CLIENT_URL}/&${code}`;

	const expiredText =
		'\n\nСсылка действительна в течение 1 часа с момента регистрации.';

	await unisenderGo.sendEmail({
		message: {
			recipients: [
				{
					email,
				},
			],
			skip_unsubscribe: 1,
			body: {
				plaintext: user
					? stripIndent`
						Для завершения входа, перейдите по ссылке ниже:
						${authLink}

						${expiredText}
					`
					: stripIndent`
						Для завершения регистрации, перейдите по ссылке ниже:
						${authLink}

						${expiredText}

						Если Вы не регистрировались на нашем сервисе — удалите или проигнорируйте это письмо.
					`,
			},
			subject: user
				? 'Подтверждение входа на TREESTORY'
				: 'Завершение регистрации на TREESTORY',
			from_email: 'noreply@treestory.ru',
			track_links: 0,
		},
	});

	reply.send({
		success: true,
		message: user
			? 'На вашу почту отправлено письмо для подтверждения входа'
			: 'На вашу почту отправлено письмо для завершения регистрации',
	});
}

// TODO: improve validation
const signUpSchema = Joi.object({
	nickname: Joi.string().required(),
	code: Joi.string().length(AUTH_LINKS_CODE_LENGTH).required(),
}).required();

async function signUpHandler(
	request: FastifyRequest<{
		Body: {
			nickname: string;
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

	const { error } = signUpSchema.validate(request.body);

	if (error) {
		reply.code(400).send({
			success: false,
			message: error.message,
		});

		return;
	}

	const { nickname, code } = request.body;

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

	const user = await usersModel.findOne({
		nickname,
	});

	if (user) {
		reply.code(409).send({
			success: false,
			message: 'Никнейм уже используется другим пользователем',
		});

		return;
	}

	const sessionId = randomUUID();

	await usersModel.create({
		userId: (await usersModel.countDocuments()) + 1,
		sessionId,
		email: authLink.email,
		nickname,
	});

	await authLink.remove();

	reply.cookie('sessionId', sessionId, COOKIE_OPTIONS).send({
		success: true,
	});
}

async function signOutHandler(request: FastifyRequest, reply: FastifyReply) {
	const user = await useUser(request);

	if (!user) {
		reply.code(401).send({
			success: false,
		});

		return;
	}

	user.sessionId = null;

	await user.save();

	reply.clearCookie('sessionId', COOKIE_OPTIONS).send({
		success: true,
	});
}

export const auth = {
	signInHandler,
	signUpHandler,
	signOutHandler,
};
