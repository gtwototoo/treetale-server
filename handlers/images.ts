import type { FastifyReply, FastifyRequest } from 'fastify';
import Joi from 'joi';
import { nanoid } from 'nanoid';

import { cloudflare } from '../_cloudflare.js';

const allowedTypes = ['image/png', 'image/jpeg', 'image/jpg', 'image/gif'];

async function uploadHandler(request: FastifyRequest, reply: FastifyReply) {
	const data = await request.file();

	if (!data) {
		reply.callNotFound();

		return;
	}

	const { fieldname, mimetype } = data;

	if (fieldname !== 'image' || !allowedTypes.includes(mimetype)) {
		reply.code(400).send({
			message: `not allowed type: ${mimetype}`,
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

	// TODO: add support actions

	reply.send({
		id,
	});
}

const deleteSchema = Joi.object({
	id: Joi.string().required(),
	actions: Joi.string().required().allow(''),
}).required();

async function deleteHandler(
	request: FastifyRequest<{
		Body: {
			id: string;
			actions: string;
		};
	}>,
	reply: FastifyReply
) {
	const { error } = deleteSchema.validate(request.body);

	if (error) {
		reply.code(400).send({
			message: error,
		});

		return;
	}

	try {
		await cloudflare.deleteImage(request.body.id);
	} catch (e) {
		console.error(e);

		if (!`${e}`.includes('Image not found')) {
			throw new Error(`${e}`);
		}
	}

	// TODO: add support actions

	reply.send({
		success: true,
	});
}

export const images = {
	uploadHandler,
	deleteHandler,
};
