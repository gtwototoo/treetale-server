import { ObjectSchema, number, object, string } from 'yup';

import type { IStoryComment } from '../models/stories.js';

const TEXT_MAX_LENGTH = 1500;

export const commentSchema: ObjectSchema<IStoryComment> = object({
	commentId: number().integer().required(),
	text: string().max(TEXT_MAX_LENGTH).default(''),
	x: number().required(),
	y: number().required(),
});
