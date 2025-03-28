import { array, number, object, string } from 'yup';
import { type TAllowedVariables } from '../models/stories.js';

export const variablesSchema = object({
	vars: array()
		.of(
			object({
				id: number().required(),
				name: string().max(15).nullable(),
				expect: string<TAllowedVariables>().required(),
				value: string().nullable().max(32),
			}),
		)
		.required(),
}).required();
