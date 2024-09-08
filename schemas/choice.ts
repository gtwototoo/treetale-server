import { ObjectSchema, boolean, number, object, string } from 'yup';
import type { IFrameChoice } from '../models/stories.js';

const TEXT_MAX_LENGTH = 100;

export const choiceSchema: ObjectSchema<IFrameChoice> = object({
	choiceId: number().integer().required(),
	frameId: number().integer().nullable().optional(),
	asInput: boolean().default(false),
	inputText: string().max(TEXT_MAX_LENGTH).default(''),
	text: string().max(TEXT_MAX_LENGTH).default(''),
});
