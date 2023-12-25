import mongoose, { type Document } from 'mongoose';
import { DEFAULT_COLOR } from '../constants.js';
import type { TRGB } from '../utils/contrast.js';

export interface IStoryOffset {
	x: number;
	y: number;
}

export interface IStoryFrameChoice {
	choiceId: number;
	frameId: number | null;
	text: string | null;
}

export interface IStoryFrame {
	frameId: number;
	imageUrl: string | null;
	title: string | null;
	text: string | null;

	/* draft */

	x: number;
	y: number;
	hidden: boolean;

	/* draft */

	choices: Array<IStoryFrameChoice>;
}

export const allowedVarsExpect = ['Строка', 'Число', 'Да/Нет'] as const;

export interface IStoryVars {
	name: string | null;
	expect: (typeof allowedVarsExpect)[number];
	value: string | null;
}

export interface IStorySchema {
	_id: string;
	storyId: number;
	userId: number;
	version: string;
	imageUrl: string | null;
	title: string | null;
	description: string | null;
	tags: Array<string>;
	color: TRGB;
	draft: boolean;
	darkTheme: boolean;

	/* draft */

	vars: Array<IStoryVars>;
	frames: Array<IStoryFrame>;
	offset: IStoryOffset;
	zoom: number;

	/* draft */

	likes: Array<number>;
	created: number;
}

export type IDocumentStories =
	| (Document<unknown, unknown, IStorySchema> &
			IStorySchema &
			Required<{
				_id: string;
			}>)
	| null;

export const storiesModel = mongoose.model<IStorySchema>(
	'stories',
	new mongoose.Schema<IStorySchema>({
		storyId: {
			type: Number,
			required: true,
		},
		userId: {
			type: Number,
			required: true,
		},
		version: {
			type: String,
			default: '1.0',
		},
		imageUrl: {
			type: String,
			default: null,
		},
		title: {
			type: String,
			default: null,
		},
		description: {
			type: String,
			default: null,
		},
		tags: {
			type: [
				{
					_id: false,
					type: String,
					required: true,
				},
			],
		},
		color: {
			type: [
				{
					_id: false,
					type: Number,
					required: true,
				},
			],
			default: DEFAULT_COLOR,
		},
		draft: {
			type: Boolean,
			default: true,
		},
		darkTheme: {
			type: Boolean,
		},

		/* draft */

		vars: [
			{
				_id: false,
				name: {
					type: String,
					default: null,
				},
				expect: {
					type: String,
					required: true,
				},
				value: {
					type: String,
					default: null,
				},
			},
		],
		frames: [
			{
				_id: false,
				frameId: {
					type: Number,
					required: true,
				},
				imageUrl: {
					type: String,
					default: null,
				},
				title: {
					type: String,
					default: null,
				},
				text: {
					type: String,
					default: null,
				},

				/* draft */

				x: {
					type: Number,
					default: 0,
				},
				y: {
					type: Number,
					default: 0,
				},
				hidden: {
					type: Boolean,
					default: false,
				},

				/* draft */

				choices: [
					{
						_id: false,
						choiceId: {
							type: Number,
							required: true,
						},
						logicOperations: [
							{
								_id: false,
								variable: {
									type: String,
									default: null,
								},
								value: {
									type: String,
									default: null,
								},
								symbol: {
									type: String,
									default: null,
								},
							},
						],
						mathOperations: [
							{
								_id: false,
								variable: {
									type: String,
									default: null,
								},
								value: {
									type: String,
									default: null,
								},
								symbol: {
									type: String,
									default: null,
								},
							},
						],
						frameId: {
							type: Number,
							default: null,
						},
						text: {
							type: String,
							default: null,
						},
					},
				],
			},
		],
		offset: {
			x: {
				type: Number,
				default: 0,
			},
			y: {
				type: Number,
				default: 0,
			},
		},
		zoom: {
			type: Number,
			default: 100,
		},

		/* draft */

		likes: [
			{
				_id: false,
				type: Number,
				required: true,
			},
		],
		created: {
			type: Number,
			default: Date.now,
		},
	}),
);
