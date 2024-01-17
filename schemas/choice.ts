import { ObjectSchema, array, number, object, string } from 'yup';
import type {
	IStoryFrameChoice,
	TComparisonOperator,
	TMathOperator,
} from '../models/stories.js';

const TEXT_MAX_LENGTH = 100;

export const choiceSchema: ObjectSchema<IStoryFrameChoice> = object({
	choiceId: number().integer().required(),
	mathOperations: array()
		.of(
			object({
				variable: string().required(),
				value: string().required(),
				symbol: string<TMathOperator>().required(),
			}),
		)
		.optional(),
	logicOperations: array()
		.of(
			object({
				variable: string().required(),
				value: string().required(),
				symbol: string<TComparisonOperator>().required(),
			}),
		)
		.optional(),
	frameId: number().integer().nullable().optional(),
	text: string().max(TEXT_MAX_LENGTH).nullable().optional(),
});
