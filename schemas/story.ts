import { array, number, object, string } from 'yup';

import { FORMAT_LIST, GENRES_LIST } from '../constants.js';
import { commentSchema } from './comment.js';
import { frameSchema } from './frame.js';
import { colorSchema } from './index.js';

export const editInformationPublishSchema = object({
	format: string().oneOf(FORMAT_LIST).required(),
	title: string().min(4).max(50),
	description: string().min(10).max(500),
	genre: string().oneOf(GENRES_LIST),
	imageUrl: string().nullable().default(''),
	tags: array().of(string().max(32)).max(12),
	color: colorSchema,
}).required();

export const editInformationSchema = object({
	format: string().oneOf(FORMAT_LIST).required(),
	title: string().nullable().max(50),
	description: string().nullable().max(500),
	genre: string().oneOf(GENRES_LIST).nullable(),
	imageUrl: string().nullable().default(''),
	tags: array().of(string().max(32)).max(12).required(),
	color: colorSchema,
}).required();

export const editAreaSchema = object({
	frames: array().of(frameSchema).required(),
	comments: array().of(commentSchema).required(),
	offset: object({
		x: number().required(),
		y: number().required(),
	}).required(),
	zoom: number().required(),
}).required();
