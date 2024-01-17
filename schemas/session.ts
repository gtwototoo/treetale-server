import { mixed, object, string } from 'yup';

import { AUTH_LINKS_CODE_LENGTH } from '../constants.js';

const NAME_MIN_LENGTH = 4;
const NAME_MAX_LENGTH = 32;

export const reuseSessionSchema = object({
	code: string().length(AUTH_LINKS_CODE_LENGTH).required(),
}).required();

export const signInSchema = object({
	value: mixed()
		.test(
			(data) =>
				string().email().isValidSync(data) ||
				string()
					.min(NAME_MIN_LENGTH)
					.max(NAME_MAX_LENGTH)
					.isValidSync(data),
		)
		.required(),
}).required();

export const signUpSchema = object({
	name: string().min(NAME_MIN_LENGTH).max(NAME_MAX_LENGTH).required(),
	code: string().length(AUTH_LINKS_CODE_LENGTH).required(),
}).required();
