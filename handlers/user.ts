import type { FastifyReply, FastifyRequest } from 'fastify';

import { useUser } from '../hooks.js';
import { usersModel } from '../models/index.js';
import { UpdateSchema } from '../schemas/user.js';
import type { TRGB } from '../utils/contrast.js';
import { throwError } from '../utils/error.js';

interface IBodyId {
	Body: {
		id: number;
	};
}

interface IUpdate {
	Body: {
		name: string;
		description: string | null;
		color: TRGB;
	};
}

async function subscribeHandler(
	request: FastifyRequest<IBodyId>,
	reply: FastifyReply,
) {
	const user = await useUser(request);

	if (!user) {
		return throwError(reply, 401);
	}

	const { id } = request.body;

	if (user.subscriptions.includes(id)) {
		return throwError(reply, 400, 'Вы уже подписаны на этого пользователя');
	}

	user.subscriptions.push(id);

	await user.save();

	reply.send({
		error: false,
	});
}

async function unsubscribeHandler(
	request: FastifyRequest<IBodyId>,
	reply: FastifyReply,
) {
	const user = await useUser(request);

	if (!user) {
		return throwError(reply, 401);
	}

	const { id } = request.body;

	const idKey = user.subscriptions.indexOf(id);

	if (idKey === -1) {
		return throwError(reply, 400, 'Вы не подписаны на этого пользователя');
	}

	user.subscriptions.splice(idKey, 1);

	await user.save();

	reply.send({
		error: false,
	});
}

async function updateHandler(
	request: FastifyRequest<IUpdate>,
	reply: FastifyReply,
) {
	const user = await useUser(request);

	if (!user) {
		return throwError(reply, 401);
	}

	const { error } = UpdateSchema.validate(request.body);

	if (error) {
		return throwError(reply, 400, error.message);
	}

	const { name, description, color } = request.body;

	let changed = false;

	if (name) {
		const matchingUser = await usersModel.findOne({
			_id: {
				$ne: user._id,
			},
			name,
		});

		if (matchingUser) {
			return throwError(
				reply,
				409,
				'Никнейм уже используется другим пользователем',
			);
		}

		user.name = name;

		changed = true;
	}

	if (description) {
		user.description = description;

		changed = true;
	}

	if (color) {
		user.color = color;

		changed = true;
	}

	if (changed) {
		await user.save();
	}

	reply.send({
		error: false,
	});
}

export const user = {
	updateHandler,
	subscribeHandler,
	unsubscribeHandler,
};
