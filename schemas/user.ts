import Joi from 'joi';
import { AUTH_LINKS_CODE_LENGTH } from '../constants.js';
import { colorSchema } from './index.js';

const NAME_MIN_LENGTH = 4;
const NAME_MAX_LENGTH = 32;

export const UpdateSchema = Joi.object({
	name: Joi.string().min(NAME_MIN_LENGTH).max(NAME_MAX_LENGTH).required(),
	imageUrl: Joi.string().allow(null).allow(''),
	description: Joi.string().allow('').allow(null).max(255),
	color: colorSchema,
}).required();

export const ReuseSessionSchema = Joi.object({
	code: Joi.string().length(AUTH_LINKS_CODE_LENGTH).required(),
}).required();

export const SignInSchema = Joi.object({
	value: Joi.alternatives()
		.try(
			Joi.string().email(),
			Joi.string().min(NAME_MIN_LENGTH).max(NAME_MAX_LENGTH),
		)
		.required(),
}).required();

export const SignUpSchema = Joi.object({
	name: Joi.string().min(NAME_MIN_LENGTH).max(NAME_MAX_LENGTH).required(),
	code: Joi.string().length(AUTH_LINKS_CODE_LENGTH).required(),
}).required();
