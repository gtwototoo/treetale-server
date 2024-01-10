import Joi from 'joi';

export const colorSchema = Joi.array()
	.items(Joi.number().integer().min(0).max(255))
	.length(3)
	.required();
