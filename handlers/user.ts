import type { FastifyReply, FastifyRequest } from 'fastify';

import type { TRGB } from '../utils/contrast.js';
import { UpdateSchema } from '../schemas/user.js';
import { throwError } from '../utils/error.js';
import { useUser } from '../hooks.js';
import { usersModel } from '../models/index.js';

async function updateHandler(
	request: FastifyRequest<{
		Body: {
			name: string;
			description: string | null;
			color: TRGB;
		};
	}>,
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
		const user2 = await usersModel.findOne({
			_id: {
				$ne: user._id,
			},
			name,
		});

		if (user2) {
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
};
