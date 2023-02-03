import mongoose from 'mongoose';

export interface IStoryFrameChoice {
	choiceId: number;
	frameId: number;
	text: string | null;
	created: number;
}

export interface IStoryFrame {
	frameId: number;
	imageId: string | null;
	text: string | null;

	/* draft */

	x: number;
	y: number;
	rotated: boolean;
	hidden: boolean;

	/* draft */

	choices: Array<IStoryFrameChoice>;
	created: number;
}

export interface IStories {
	_id: string;
	storyId: number;
	userId: number;
	imageId: string | null;
	title: string | null;
	description: string | null;
	tags: Array<string>;
	color: Array<number> | null;
	draft: boolean;

	/* draft */

	frames: Array<IStoryFrame>;
	grabbingOffsets: {
		x: number;
		y: number;
	};
	grabbingScale: number;

	/* draft */

	likes: Array<number>;
	created: number;
}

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
				type: String,
				required: true,
			},
		],
		color: {
			type: [
				{
					type: Number,
					required: true,
				},
			],
			default: null,
		},
		draft: {
			type: Boolean,
			default: true,
		},

		/* draft */

		frames: [
			{
				frameId: {
					type: Number,
					required: true,
				},
				imageId: {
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
						created: {
							type: Number,
							default: Date.now,
						},
					},
				],
				created: {
					type: Number,
					default: Date.now,
				},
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
