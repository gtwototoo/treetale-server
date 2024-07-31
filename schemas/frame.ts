import { ObjectSchema, array, boolean, number, object, string } from 'yup';

import type {
	IStoryFrame,
	TComparisonOperator,
	TMathOperator,
} from '../models/stories.js';
import { choiceSchema } from './choice.js';

const TITLE_MIN_LENGTH = 4;
const TITLE_MAX_LENGTH = 32;
const TEXT_MAX_LENGTH = 1500;
const CHOICES_MAX_COUNT = 10;

export const frameSchema: ObjectSchema<IStoryFrame> = object({
	frameId: number().integer().required(),
	imageUrl: string().nullable().default(null),
	soundUrl: string().nullable().default(null),
	modificators: array()
		.of(
			object({
				modificatorId: number().integer().required(),
				variable: string().nullable().required(),
				value: string().nullable().required(),
				symbol: string<TMathOperator | TComparisonOperator>().required(),
				choiceId: number().integer().optional(),
				type: string<'logic' | 'math'>().required(),
			}),
		)
		.required(),
	title: string().min(TITLE_MIN_LENGTH).max(TITLE_MAX_LENGTH).required(),
	text: string().max(TEXT_MAX_LENGTH).default(''),
	x: number().required(),
	y: number().required(),
	hidden: boolean().required(),
	choices: array().of(choiceSchema).max(CHOICES_MAX_COUNT).required(),
});
