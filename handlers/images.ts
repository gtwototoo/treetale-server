import type { FastifyReply, FastifyRequest } from 'fastify';
import Joi from 'joi';
import { nanoid } from 'nanoid';

import { useUser } from '../hooks.js';
import { storiesModel } from '../models/index.js';
import { cloudflare } from '../_cloudflare.js';
import { validateStoryActions } from './_images-validation.js';

const allowedTypes = ['image/png', 'image/jpeg', 'image/jpg', 'image/gif'];

const allowedActions = [
	'avatarId',
	'storyImageId',
	'storyFrameImageId',
] as const;

export type IActions = (typeof allowedActions)[number];

export interface IQueryStory {
	storyId?: string;
	frameId?: string;
}

const UploadSchema = Joi.object({
	fieldname: Joi.string().valid('image').required(),
	mimetype: Joi.string()
		.valid(...allowedTypes)
		.required(),

	// query
	actions: Joi.string()
		.valid(...allowedActions)
		.required(),
	storyId: Joi.number().integer(),
	frameId: Joi.number().integer(),
}).required();

async function uploadHandler(
	request: FastifyRequest<{
		Querystring: {
			actions: IActions;
		} & IQueryStory;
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
			message: 'file not specified',
		});

		return;
	}

	const { fieldname, mimetype } = data;

	const { actions, storyId, frameId } = request.query;

	const { error } = UploadSchema.validate({
		fieldname,
		mimetype,

		// query
		actions,
		storyId,
		frameId,
	});

	if (error) {
		reply.code(400).send({
			success: false,
			message: error.message,
		});

		return;
	}

	const story = await validateStoryActions(
		true,
		actions,
		{
			storyId,
			frameId,
		},
		reply
	);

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

	if (actions === 'avatarId') {
		user.avatarId = id;

		await user.save();
	} else if (story) {
		if (actions === 'storyImageId') {
			story.imageId = id;

			await story.save();
		} else if (actions === 'storyFrameImageId' && frameId) {
			await storiesModel.updateOne(
				{
					'frames.frameId': +frameId,
				},
				{
					$set: {
						'frames.$.imageId': id,
					},
				}
			);
		}
	} else {
		throw new Error('not implemented');
	}

	reply.send({
		success: true,
		id,
	});
}

const DeleteSchema = Joi.object({
	id: Joi.string().length(21).required(),
	actions: Joi.string()
		.valid(...allowedActions)
		.required(),
	storyId: Joi.number().integer(),
	frameId: Joi.number().integer(),
}).required();

async function deleteHandler(
	request: FastifyRequest<{
		Body: {
			id: string;
			actions: IActions;
		} & IQueryStory;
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

	const { error } = DeleteSchema.validate(request.body);

	if (error) {
		reply.code(400).send({
			success: false,
			message: error.message,
		});

		return;
	}

	const { id, actions, storyId, frameId } = request.body;

	const story = await validateStoryActions(
		false,
		actions,
		{
			storyId,
			frameId,
		},
		reply
	);

	try {
		await cloudflare.deleteImage(id);
	} catch (e) {
		console.error(e);

		if (!`${e}`.includes('Image not found')) {
			throw new Error(`${e}`);
		}
	}

	if (actions === 'avatarId') {
		user.avatarId = null;

		await user.save();
	} else if (story) {
		if (actions === 'storyImageId') {
			story.imageId = null;

			await story.save();
		} else if (actions === 'storyFrameImageId' && frameId) {
			await storiesModel.updateOne(
				{
					'frames.frameId': +frameId,
				},
				{
					$set: {
						'frames.$.imageId': null,
					},
				}
			);
		}
	} else {
		throw new Error('not implemented');
	}

	reply.send({
		success: true,
	});
}

export const images = {
	uploadHandler,
	deleteHandler,
};
