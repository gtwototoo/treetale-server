import Joi from 'joi';

export const allowedFolders = ['avatars', 'frames', 'stories'] as const;

export const UploadSchema = Joi.object({
	folder: Joi.string()
		.valid(...allowedFolders)
		.required(),
	storyId: Joi.number().integer(),
	frameId: Joi.number().integer(),
}).required();

export const DeleteSchema = Joi.object({
	id: Joi.string().uuid().required(),
	folder: Joi.string()
		.valid(...allowedFolders)
		.required(),
	storyId: Joi.number().integer(),
	frameId: Joi.number().integer(),
}).required();
