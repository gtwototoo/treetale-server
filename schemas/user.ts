import { object, string } from 'yup';

import { colorSchema } from './index.js';

const NAME_MIN_LENGTH = 4;
const NAME_MAX_LENGTH = 32;

export const updateUserSchema = object({
	name: string().min(NAME_MIN_LENGTH).max(NAME_MAX_LENGTH).required(),
	imageUrl: string().nullable().default(''),
	description: string().max(255).nullable().default(''),
	linkName: string().max(20).required(),
	color: colorSchema,
}).required();
