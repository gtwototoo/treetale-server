import mongoose from 'mongoose';

export interface IProgressData {
	storyId: number;
	version: number;
	readerId: number;
	choices: Array<number>;
	started?: number;
	updated?: number;
}

const progressSchema = new mongoose.Schema<IProgressData>(
	{
		storyId: Number,
		version: Number,
		readerId: Number,
		choices: Array,
		started: {
			type: Number,
			default: Date.now,
		},
		updated: {
			type: Number,
			default: Date.now,
		},
	},
	{
		versionKey: false,
	},
);

export const ProgressModel = mongoose.model<IProgressData>(
	'progress',
	progressSchema,
);
