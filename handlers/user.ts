import type { FastifyReply, FastifyRequest } from 'fastify';
import Joi from 'joi';

import { useUser } from '../hooks.js';

// TODO: improve validation
const UpdateSchema = Joi.object({
	description: Joi.string().allow(null),
}).required();

async function updateHandler(
	request: FastifyRequest<{
		Body: {
			description: string | null;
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

	const { description } = request.body;

	let changed = false;

	if (description) {
		user.description = description;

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
