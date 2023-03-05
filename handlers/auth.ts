import type { FastifyReply, FastifyRequest } from 'fastify';
import Joi from 'joi';
import ms from 'ms';
import { nanoid } from 'nanoid';
import { randomUUID } from 'node:crypto';

import { turnstile, unisenderGo } from '../classes/index.js';
import { AUTH_LINKS_CODE_LENGTH, COOKIE_OPTIONS } from '../constants.js';
import { useUser } from '../hooks.js';
import { authLinksModel, usersModel } from '../models/index.js';

const SignInSchema = Joi.object({
	value: Joi.alternatives()
		.try(Joi.string().email(), Joi.string().min(6).max(32))
		.required(),
	token: Joi.string()
		.regex(/^0x4AAAAAAA/)
		.required(),
}).required();

async function signInHandler(
	request: FastifyRequest<{
		Body: {
			value: string;
			token: string;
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

	const { error } = SignInSchema.validate(request.body);

	if (error) {
		reply.code(400).send({
			error: true,
			message: error.message,
		});

		return;
	}

	const { value, token } = request.body;

	try {
		await turnstile.validate(request.ip, token);
	} catch (e) {
		console.error(e);

		reply.code(429).send({
			error: true,
			message: 'Проверка на человека не пройдена',
		});

		return;
	}

	const user = await usersModel.findOne({
		$or: [
			{
				name: value,
			},
			{
				email: value,
			},
		],
	});

	if (!user && !value.includes('@')) {
		reply.code(404).send({
			error: true,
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
			error: true,
			message: 'Попробуйте немного позже',
		});

		return;
	}

	const code = nanoid(AUTH_LINKS_CODE_LENGTH);

	await authLinksModel.create({
		email,
		code,
	});

	const authLinkHref = `${process.env.TREESTORY_CLIENT_URL}/&${code}`;

	const expiredText =
		'Ссылка действительна в течение 1 часа с момента регистрации.';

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
		error: false,
		message: user
			? 'На вашу почту отправлено письмо для подтверждения входа'
			: 'На вашу почту отправлено письмо для завершения регистрации',
	});
}

const SignUpSchema = Joi.object({
	name: Joi.string().min(6).max(32).required(),
	code: Joi.string().length(AUTH_LINKS_CODE_LENGTH).required(),
}).required();

async function signUpHandler(
	request: FastifyRequest<{
		Body: {
			name: string;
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

	const { error } = SignUpSchema.validate(request.body);

	if (error) {
		reply.code(400).send({
			error: true,
			message: error.message,
		});

		return;
	}

	const { name, code } = request.body;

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

	const user = await usersModel.findOne({
		name,
	});

	if (user) {
		reply.code(409).send({
			error: true,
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
			name,
		}),
		authLinksModel.deleteMany({
			email,
		}),
	]);

	reply.cookie('sessionId', sessionId, COOKIE_OPTIONS).send({
		error: false,
	});
}

async function signOutHandler(request: FastifyRequest, reply: FastifyReply) {
	const user = await useUser(request);

	if (!user) {
		reply.code(401).send({
			error: true,
		});

		return;
	}

	user.sessionId = null;

	await user.save();

	reply.clearCookie('sessionId', COOKIE_OPTIONS).send({
		error: false,
	});
}

export const auth = {
	signInHandler,
	signUpHandler,
	signOutHandler,
};
