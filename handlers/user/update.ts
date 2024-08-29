import type { FastifyReply, FastifyRequest } from 'fastify';

import type { ValidationError } from 'yup';
import { usersModel } from '../..//models/index.js';
import { updateUserSchema } from '../..//schemas/user.js';
import type { TRGB } from '../..//utils/contrast.js';
import { throwError } from '../..//utils/error.js';
import { useUser } from '../../hooks.js';

interface BodyUpdate {
	Body: {
		name: string;
		description: string | null;
		color: TRGB;
		linkName: string;
	};
}

export async function updateHandler(
	request: FastifyRequest<BodyUpdate>,
	reply: FastifyReply,
): Promise<void> {
	const user = await useUser(request);

	if (!user) {
		return throwError(reply, 401);
	}

	try {
		await updateUserSchema.validate(request.body);
	} catch (error) {
		return throwError(reply, 400, (error as ValidationError).errors[0]);
	}

	const { name, description, color, linkName } = request.body;

	let changed = false;

	if (linkName) {
		const matchingUser = await usersModel.findOne({
			_id: {
				$ne: user._id,
			},
			linkName,
		});

		if (matchingUser) {
			return throwError(
				reply,
				409,
				'Никнейм уже используется другим пользователем',
			);
		}

		user.linkName = linkName;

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

	if (name) {
		user.name = name;

		changed = true;
	}

	if (changed) {
		await user.save();
	}

	reply.send({
		error: false,
	});
}
