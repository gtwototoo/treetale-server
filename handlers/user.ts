import type { FastifyReply, FastifyRequest } from 'fastify';
import Joi from 'joi';

import { useUser } from '../hooks.js';
import { usersModel } from '../models/index.js';

// TODO: improve validation
const UpdateSchema = Joi.object({
	name: Joi.string().required(),
	description: Joi.string().allow(null).required(),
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
			success: false,
		});

		return;
	}

	const { error } = UpdateSchema.validate(request.body);

	if (error) {
		reply.code(400).send({
			success: false,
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
				success: false,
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
		success: true,
	});
}

export const user = {
	updateHandler,
};
