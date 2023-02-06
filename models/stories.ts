import mongoose, { type Document } from 'mongoose';

export interface IStoryFrameChoice {
	choiceId: number;
	frameId: number;
	text: string | null;
}

export const allowedVarsExpect = ['Строка', 'Число'] as const;

export type IStoryVarsExpect = (typeof allowedVarsExpect)[number];

export interface IStoryVars {
	name: string | null;
	expect: IStoryVarsExpect;
	value: string | null;
}

export interface IStoryFrame {
	frameId: number;
	imageId: string | null;
	title: string | null;
	text: string | null;

	/* draft */

	x: number;
	y: number;
	rotated: boolean;
	hidden: boolean;

	/* draft */

	choices: Array<IStoryFrameChoice>;
}

export interface IStoryGrabbingOffsets {
	x: number;
	y: number;
}

export interface IStories {
	_id: string;
	storyId: number;
	userId: number;
	imageId: string | null;
	title: string | null;
	description: string | null;
	tags: Array<string>;
	color: Array<number>;
	draft: boolean;

	/* draft */

	vars: Array<IStoryVars>;
	frames: Array<IStoryFrame>;
	grabbingOffsets: IStoryGrabbingOffsets;
	grabbingScale: number;

	/* draft */

	likes: Array<number>;
	created: number;
}

export type IDocumentStories =
	| (Document<unknown, any, IStories> &
			IStories &
			Required<{
				_id: string;
			}>)
	| null;

export const storiesModel = mongoose.model<IStories>(
	'stories',
	new mongoose.Schema<IStories>({
		storyId: {
			type: Number,
			required: true,
		},
		userId: {
			type: Number,
			required: true,
		},
		imageId: {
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
		tags: [
			{
				_id: false,
				type: String,
				required: true,
			},
		],
		color: [
			{
				_id: false,
				type: Number,
				required: true,
			},
		],
		draft: {
			type: Boolean,
			default: true,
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
				imageId: {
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
				rotated: {
					type: Boolean,
					default: false,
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
		grabbingOffsets: {
			x: {
				type: Number,
				default: 0,
			},
			y: {
				type: Number,
				default: 0,
			},
		},
		grabbingScale: {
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
	})
);
