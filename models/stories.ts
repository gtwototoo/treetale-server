import mongoose from 'mongoose';

export interface IStories {
	_id: string;
	storyId: number;
	userId: number;
	avatarId: string | null;
	title: string | null;
	description: string | null;
	tags: Array<string>;
	color: Array<number>;
	draft: boolean;

	/* draft */

	// TODO: add type
	frames: Array<unknown>;
	grabbingOffsets: {
		x: number;
		y: number;
	};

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
		avatarId: {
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
		color: [
			{
				type: Number,
				required: true,
			},
		],
		draft: {
			type: Boolean,
			default: true,
		},

		/* draft */

		frames: Array,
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
