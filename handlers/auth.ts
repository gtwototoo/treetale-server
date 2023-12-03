import { AUTH_LINKS_CODE_LENGTH, COOKIE_OPTIONS } from '../constants.js';
import type { FastifyReply, FastifyRequest } from 'fastify';
import { SignInSchema, SignUpSchema } from '../schemas/user.js';
import { authLinksModel, usersModel } from '../models/index.js';

import ms from 'ms';
import { nanoid } from 'nanoid';
import { randomUUID } from 'node:crypto';
import { throwError } from '../utils/error.js';
import { useUser } from '../hooks.js';

async function signInHandler(
	request: FastifyRequest<{
		Body: {
			value: string;
		};
	}>,
	reply: FastifyReply,
) {
	if (await useUser(request)) {
		return throwError(reply, 401);
	}

	const { error } = SignInSchema.validate(request.body);

	if (error) {
		return throwError(reply, 400, error.message);
	}

	const { value } = request.body;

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
			$gte: Date.now() - ms('10m'),
		},
	});

	if (authLink) {
		return throwError(reply, 202, 'Попробуйте немного позже');
	}

	const code = nanoid(AUTH_LINKS_CODE_LENGTH);

	await authLinksModel.create({
		email,
		code,
	});

	const authLinkHref = `${process.env.TREETALE_CLIENT_URL}/&${code}`;

	// const expiredText =
	// 	'Ссылка действительна в течение 1 часа с момента регистрации.';

	// await unisenderGo.sendEmail({
	// 	message: {
	// 		recipients: [
	// 			{
	// 				email,
	// 			},
	// 		],
	// 		skip_unsubscribe: 1,
	// 		body: {
	// 			plaintext: user
	// 				? `Для завершения входа, перейдите по ссылке ниже:\n${authLinkHref}\n\n${expiredText}`
	// 				: `Для завершения регистрации, перейдите по ссылке ниже:\n${authLinkHref}\n\n${expiredText}\n\nЕсли Вы не регистрировались на нашем сервисе — удалите или проигнорируйте это письмо.`,
	// 		},
	// 		subject: user
	// 			? 'Подтверждение входа на TREETALE'
	// 			: 'Завершение регистрации на TREETALE',
	// 		from_email: 'noreply@treetale.ru',
	// 		track_links: 0,
	// 	},
	// });

	reply.send({
		error: false,
		message: authLinkHref,
		// message: user
		// ? 'На вашу почту отправлено письмо для подтверждения входа'
		// : 'На вашу почту отправлено письмо для завершения регистрации',
	});
}

async function signUpHandler(
	request: FastifyRequest<{
		Body: {
			name: string;
			code: string;
		};
	}>,
	reply: FastifyReply,
) {
	if (await useUser(request)) {
		return throwError(reply, 401);
	}

	const { error } = SignUpSchema.validate(request.body);

	if (error) {
		return throwError(reply, 400, error.message);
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
