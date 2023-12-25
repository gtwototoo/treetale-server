import Joi from 'joi';

export const colorSchema = Joi.array()
	.items(Joi.number().integer())
	.length(3)
	.required();
