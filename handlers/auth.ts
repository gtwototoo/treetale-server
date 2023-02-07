import type { FastifyReply, FastifyRequest } from 'fastify';
import Joi from 'joi';
import ms from 'ms';
import { nanoid } from 'nanoid';
import { randomUUID } from 'node:crypto';

import { turnstile, unisenderGo } from '../classes/index.js';
import { AUTH_LINKS_CODE_LENGTH, COOKIE_OPTIONS } from '../constants.js';
import { useUser } from '../hooks.js';
import { authLinksModel, usersModel } from '../models/index.js';

// TODO: improve validation
const SignInSchema = Joi.object({
	value: Joi.string().required(),
	turnstileToken: Joi.string().required(),
}).required();

async function signInHandler(
	request: FastifyRequest<{
		Body: {
			value: string;
			turnstileToken: string;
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

	const { error } = SignInSchema.validate(request.body);

	if (error) {
		reply.code(400).send({
			success: false,
			message: error.message,
		});

		return;
	}

	const { value, turnstileToken } = request.body;

	try {
		await turnstile.validate(request.ip, turnstileToken);
	} catch (e) {
		console.error(e);

		reply.code(422).send({
			success: false,
			message: 'Проверка на человека не пройдена',
		});

		return;
	}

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

	const authLink = await authLinksModel.findOne({
		email,
		created: {
			$gte: Date.now() - ms('10m'),
		},
	});

	if (authLink) {
		reply.code(202).send({
			success: false,
			message: 'Попробуйте немного позже',
		});

		return;
	}

	const code = nanoid(AUTH_LINKS_CODE_LENGTH);

	await authLinksModel.create({
		email,
		code,
	});

	const authLinkHref = `${process.env.CLIENT_URL}/&${code}`;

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
					? `Для завершения входа, перейдите по ссылке ниже:\n${authLinkHref}\n\n${expiredText}`
					: `Для завершения регистрации, перейдите по ссылке ниже:\n${authLinkHref}\n\n${expiredText}\n\nЕсли Вы не регистрировались на нашем сервисе — удалите или проигнорируйте это письмо.`,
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
const SignUpSchema = Joi.object({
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

	const { error } = SignUpSchema.validate(request.body);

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

	const { email } = authLink;

	const sessionId = randomUUID();

	await Promise.all([
		usersModel.create({
			userId: (await usersModel.countDocuments()) + 1,
			sessionId,
			email,
			nickname,
		}),
		authLinksModel.deleteMany({
			email,
		}),
	]);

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
