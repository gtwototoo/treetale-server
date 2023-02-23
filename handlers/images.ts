import type { FastifyReply, FastifyRequest } from 'fastify';
import FormData from 'form-data';
import { got } from 'got';
import Joi from 'joi';

import { isDevelopment } from '../helpers.js';
import { useUser } from '../hooks.js';
import { deleteImagesModel, storiesModel } from '../models/index.js';
import { validateSA } from './_images-validation.js';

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

	const file = await request.file();

	if (!file) {
		reply.code(400).send({
			success: false,
			message: 'file not specified',
		});

		return;
	}

	const { fieldname, mimetype } = file;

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

	const story = await validateSA(
		true,
		actions,
		{
			storyId,
			frameId,
		},
		reply
	);

	const buffer = await file.toBuffer();

	if (file.file.truncated) {
		reply.code(413).send({
			error: true,
		});

		return;
	}

	// upload
	const form = new FormData();

	form.append('image', buffer, {
		knownLength: Buffer.byteLength(buffer),
	});

	const { imageId } = await got.post<{
		imageId: string;
	}>(
		`${process.env.TIMAGES_API_URL}/upload?dev=${isDevelopment}&key=treestory`,
		{
			body: form,
			headers: {
				authorization: process.env.TIMAGES_API_KEY,
				...form.getHeaders(),
			},
			responseType: 'json',
			resolveBodyOnly: true,
		}
	);

	if (actions === 'avatarId') {
		user.avatarId = imageId;

		await user.save();
	} else if (story) {
		if (actions === 'storyImageId') {
			story.imageId = imageId;

			await story.save();
		} else if (actions === 'storyFrameImageId' && frameId) {
			await storiesModel.updateOne(
				{
					'frames.frameId': +frameId,
				},
				{
					$set: {
						'frames.$.imageId': imageId,
					},
				}
			);
		}
	} else {
		throw new Error('not implemented');
	}

	reply.send({
		success: true,
		imageId,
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

	const story = await validateSA(
		false,
		actions,
		{
			storyId,
			frameId,
		},
		reply
	);

	await deleteImagesModel.create({
		imageId: id,
	});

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
