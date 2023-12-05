import Joi from 'joi';
import { AUTH_LINKS_CODE_LENGTH } from '../constants.js';

export const UpdateSchema = Joi.object({
	name: Joi.string().min(6).max(32).required(),
	imageUrl: Joi.string().allow(null).allow(''),
	description: Joi.string().allow('').allow(null).max(255),
	color: Joi.array().items(Joi.number().integer()).max(3).required(),
}).required();

export const ReuseSessionSchema = Joi.object({
	code: Joi.string().length(AUTH_LINKS_CODE_LENGTH).required(),
}).required();

export const SignInSchema = Joi.object({
	value: Joi.alternatives()
		.try(Joi.string().email(), Joi.string().min(6).max(32))
		.required(),
}).required();

export const SignUpSchema = Joi.object({
	name: Joi.string().min(6).max(32).required(),
	code: Joi.string().length(AUTH_LINKS_CODE_LENGTH).required(),
}).required();
