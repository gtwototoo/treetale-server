import { array, object, string } from 'yup';
import { type IAllowedVariables } from '../models/stories.js';

export const variablesSchema = object({
	vars: array()
		.of(
			object({
				name: string().nullable().max(12),
				expect: string<IAllowedVariables>().required(),
				value: string().nullable().max(32),
			}),
		)
		.required(),
}).required();
