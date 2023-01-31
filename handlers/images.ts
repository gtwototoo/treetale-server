import type { FastifyReply, FastifyRequest } from 'fastify';
import Joi from 'joi';
import { nanoid } from 'nanoid';

import { useUser } from '../hooks.js';
import { cloudflare } from '../_cloudflare.js';

type IActions = 'avatarId' | 'storyAvatarId' | 'storyFrameAvatarId';

const allowedTypes = ['image/png', 'image/jpeg', 'image/jpg', 'image/gif'];

// TODO: add actions is required for this action
async function uploadHandler(
	request: FastifyRequest<{
		Querystring: {
			actions: IActions;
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

	const data = await request.file();

	if (!data) {
		reply.code(400).send({
			success: false,
		});

		return;
	}

	const { fieldname, mimetype } = data;

	if (fieldname !== 'image' || !allowedTypes.includes(mimetype)) {
		reply.code(400).send({
			success: false,
			message: `type not allowed: ${mimetype}`,
		});

		return;
	}

	const id = nanoid();
	const fileName = `${id}.${mimetype.replace('image/', '')}`;

	const buffer = await data.toBuffer();

	await cloudflare.createImageFromBuffer(
		{
			id,
			fileName,
		},
		buffer
	);

	// TODO: add next actions: storyAvatarId, storyFrameAvatarId
	if (request.query.actions === 'avatarId') {
		user.avatarId = id;

		await user.save();
	}

	reply.send({
		success: true,
		id,
	});
}

const deleteSchema = Joi.object({
	id: Joi.string().required(),
	actions: Joi.string().required().allow(''),
}).required();

// TODO: add actions is required for this action
async function deleteHandler(
	request: FastifyRequest<{
		Body: {
			id: string;
			actions: IActions;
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

	const { error } = deleteSchema.validate(request.body);

	if (error) {
		reply.code(400).send({
			success: false,
			message: error.message,
		});

		return;
	}

	const { id, actions } = request.body;

	try {
		await cloudflare.deleteImage(id);
	} catch (e) {
		console.error(e);

		if (!`${e}`.includes('Image not found')) {
			throw new Error(`${e}`);
		}
	}

	// TODO: add next actions: storyAvatarId, storyFrameAvatarId
	if (actions === 'avatarId') {
		user.avatarId = null;

		await user.save();
	}

	reply.send({
		success: true,
	});
}

export const images = {
	uploadHandler,
	deleteHandler,
};
