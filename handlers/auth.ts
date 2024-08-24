import type { FastifyReply, FastifyRequest } from 'fastify';
import { AUTH_LINKS_CODE_LENGTH, COOKIE_OPTIONS } from '../constants.js';
import { authLinksModel, usersModel } from '../models/index.js';
import { signInSchema, signUpSchema } from '../schemas/session.js';

import ms from 'ms';
import { nanoid } from 'nanoid';
import { randomUUID } from 'node:crypto';
import nodemailer from 'nodemailer';
import type { ValidationError } from 'yup';
import { useUser } from '../hooks.js';
import { throwError } from '../utils/error.js';
import authHtml from './auth-html.js';

interface IBodySignIn {
	Body: {
		value: string;
	};
}

interface IBodySignUp {
	Body: {
		name: string;
		code: string;
	};
}

async function signInHandler(
	request: FastifyRequest<IBodySignIn>,
	reply: FastifyReply,
) {
	if (await useUser(request)) {
		return throwError(reply, 401);
	}

	try {
		await signInSchema.validate(request.body);
	} catch (error) {
		return throwError(reply, 400, (error as ValidationError).errors[0]);
	}

	const value = request.body.value.toLowerCase().trim();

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
		return throwError(reply, 404, 'Пользователь не найден');
	}

	const email = user ? user.email : value;

	const authLink = await authLinksModel.findOne({
		email,
		created: {
			$gte: Date.now() - ms('5m'),
		},
	});

	if (authLink) {
		return throwError(reply, 402, 'Можно отправлять раз в 5 минут');
	}

	const code = nanoid(AUTH_LINKS_CODE_LENGTH);

	await authLinksModel.create({
		email,
		code,
	});

	const authLinkHref = `${process.env.TREETALE_CLIENT_URL}/&${code}`;

	const transporter = nodemailer.createTransport({
		host: process.env.SMTP_HOST,
		port: 465,
		secure: true,
		auth: {
			user: process.env.SMTP_USER,
			pass: process.env.SMTP_PASSWORD,
		},
	});

	try {
		await transporter.verify();

		const expiredText =
			'Ссылка действительна в течение 1 часа с момента регистрации.';

		const emailHtmlText = user
			? `Вы запросили авторизацию на платформе.\nДля завершения
		авторизации, вам необходимо перейти по ссылке ниже.\n${expiredText}`
			: `Вы запросили регистрацию на платформе.\nДля завершения регистрации,
		вам необходимо перейти по ссылке ниже.\n${expiredText}\nЕсли Вы не
		регистрировались на нашем сервисе — удалите или проигнорируйте это
		письмо.`;
		const emailButtonText = user ? 'Авторизоваться' : 'Зарегистрироваться';
		const emailImg = `${process.env.TREETALE_CLIENT_URL}/full-logo.png`;
		const subject = user
			? 'Подтверждение входа на TREETALE'
			: 'Завершение регистрации на TREETALE';
		const text = user
			? `Для завершения входа, перейдите по ссылке ниже:\n${authLinkHref}\n\n${expiredText}`
			: `Для завершения регистрации, перейдите по ссылке ниже:\n${authLinkHref}\n\n${expiredText}\n\nЕсли Вы не регистрировались на нашем сервисе — удалите или проигнорируйте это письмо.`;

		await transporter.sendMail({
			from: '"TREETALE (Истории, комиксы, фанфики, тесты)" <noreply@treetale.ru>',
			to: email,
			subject,
			text,
			html: authHtml(emailHtmlText, authLinkHref, emailButtonText, emailImg),
		});
	} catch (e) {
		console.error(e);

		return throwError(reply, 409, 'Ошибка почтового сервиса');
	}

	reply.send({
		error: false,
		message: user
			? 'На вашу почту отправлено письмо для подтверждения входа'
			: 'На вашу почту отправлено письмо для завершения регистрации',
	});
}

async function signUpHandler(
	request: FastifyRequest<IBodySignUp>,
	reply: FastifyReply,
): Promise<void> {
	if (await useUser(request)) {
		return throwError(reply, 401);
	}

	try {
		await signUpSchema.validate(request.body);
	} catch (error) {
		return throwError(reply, 400, (error as ValidationError).errors[0]);
	}

	const { name, code } = request.body;

	const authLink = await authLinksModel.findOne({
		code,
	});

	if (!authLink) {
		return throwError(reply, 404, 'Код авторизации не найден');
	}

	const user = await usersModel.findOne({
		name,
	});

	if (user) {
		return throwError(
			reply,
			409,
			'Никнейм уже используется другим пользователем',
		);
	}

	const { email } = authLink;

	const sessionId = randomUUID();

	await Promise.all([
		usersModel.create({
			userId: (await usersModel.countDocuments()) + 1,
			sessionId,
			email,
			name,
			linkName: name.toLowerCase(),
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
		return throwError(reply, 401);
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
