import mongoose from 'mongoose';

export interface IProgress {
	choiceId: number;
	frameId: number;
	nextFrameId: number;
}

export interface IProgressData {
	storyId: number;
	version: string;
	readerId: number;
	choices: Array<IProgress>;
	started?: number;
	updated?: number;
}

const progressSchema = new mongoose.Schema<IProgressData>(
	{
		storyId: Number,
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
		version: String,
	},
	{
		versionKey: false,
	},
);

export const ProgressModel = mongoose.model<IProgressData>(
	'progress',
	progressSchema,
);
