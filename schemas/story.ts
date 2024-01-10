import Joi from 'joi';
import { GENRES_LIST } from '../constants.js';
import { allowedVarsExpect } from '../models/stories.js';
import { colorSchema } from './index.js';

const ChoiceSchema = Joi.object({
	choiceId: Joi.number().integer().required(),
	mathOperations: Joi.array().items(
		Joi.object({
			variable: Joi.string(),
			value: Joi.string(),
			symbol: Joi.string(),
			_id: Joi.string(),
		}),
	),
	logicOperations: Joi.array().items(
		Joi.object({
			variable: Joi.string(),
			value: Joi.string(),
			symbol: Joi.string(),
			_id: Joi.string(),
		}),
	),
	frameId: Joi.number().integer().allow(null),
	text: Joi.string().allow(null).max(100),
});

const FrameSchema = Joi.object({
	frameId: Joi.number().integer().required(),
	imageUrl: Joi.string().allow(null).allow(''),
	title: Joi.string().min(4).max(25).allow(null),
	text: Joi.string().max(1500).allow(null),
	x: Joi.number().required(),
	y: Joi.number().required(),
	hidden: Joi.boolean().required(),
	choices: Joi.array().items(ChoiceSchema).max(10).required(),
});

export const statuses = ['draft', 'review', 'published'] as const;

export const EditInformationPublishSchema = Joi.object({
	title: Joi.string().min(4).max(50),
	description: Joi.string().min(10).max(500),
	genre: Joi.string().valid(...GENRES_LIST),
	imageUrl: Joi.string().allow(null).allow(''),
	tags: Joi.array().items(Joi.string().max(32)).max(12),
	color: colorSchema,
}).required();

export const EditInformationSchema = Joi.object({
	title: Joi.string().allow(null).max(50),
	description: Joi.string().allow(null).max(500),
	genre: Joi.string()
		.valid(...GENRES_LIST)
		.allow(null)
		.allow(''),
	imageUrl: Joi.string().allow(null).allow(''),
	tags: Joi.array().items(Joi.string().max(32)).max(12).required(),
	color: colorSchema,
}).required();

export const EditVarsSchema = Joi.object({
	vars: Joi.array()
		.items(
			Joi.object({
				name: Joi.string().allow(null).max(12),
				expect: Joi.string()
					.valid(...allowedVarsExpect)
					.required(),
				value: Joi.string().allow(null).max(32),
			}),
		)
		.required(),
}).required();

export const EditNotesSchema = Joi.object({
	notes: Joi.array()
		.items(
			Joi.object({
				text: Joi.string().max(500),
				tags: Joi.array().items(Joi.string().max(32)).max(12),
			}),
		)
		.required(),
}).required();

export const EditAreaSchema = Joi.object({
	frames: Joi.array().items(FrameSchema).required(),
	offset: Joi.object({
		x: Joi.number().required(),
		y: Joi.number().required(),
	}).required(),
	zoom: Joi.number().required(),
}).required();
