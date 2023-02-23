import type { FastifyReply, FastifyRequest } from 'fastify';
import Joi from 'joi';

import { useUser } from '../hooks.js';
import { usersModel } from '../models/index.js';

// TODO: improve validation
const UpdateSchema = Joi.object({
	name: Joi.string().min(6).max(32).required(),
	description: Joi.string().allow(null).max(252).required(),
	color: Joi.array().items(Joi.number()).required(),
}).required();

async function updateHandler(
	request: FastifyRequest<{
		Body: {
			name: string;
			description: string | null;
			color: Array<number>;
		};
	}>,
	reply: FastifyReply
) {
	const user = await useUser(request);

	if (!user) {
		reply.code(401).send({
			error: true,
		});

		return;
	}

	const { error } = UpdateSchema.validate(request.body);

	if (error) {
		reply.code(400).send({
			error: true,
			message: error.message,
		});

		return;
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
			reply.code(409).send({
				error: true,
				message: 'Никнейм уже используется другим пользователем',
			});

			return;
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
