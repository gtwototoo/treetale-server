import { randomUUID } from 'crypto';
import type { FastifyReply, FastifyRequest } from 'fastify';
import { ValidationError } from 'yup';
import { COOKIE_OPTIONS } from '../../constants.js';
import { useUser } from '../../hooks.js';
import { authLinksModel } from '../../models/auth-links.js';
import { usersModel } from '../../models/users.js';
import { signUpSchema } from '../../schemas/session.js';
import { throwError } from '../../utils/error.js';

interface BodySignUp {
	Body: {
		name: string;
		code: string;
	};
}

export async function signUpHandler(
	request: FastifyRequest<BodySignUp>,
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
