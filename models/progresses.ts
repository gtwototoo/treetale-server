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
	choices: IProgress[];
	archived: boolean;
	started?: number;
	updated?: number;
}

const progressSchema = new mongoose.Schema<IProgressData>(
	{
		storyId: Number,
		readerId: Number,
		choices: Array,
		archived: {
			type: Boolean,
			default: false,
		},
		started: {
			type: Number,
			default: Date.now,
		},
		updated: {
			type: Number,
			default: Date.now,
		},
		version: {
			type: String,
			default: '1.0',
		},
	},
	{
		versionKey: false,
	},
);

export const progressModel = mongoose.model<IProgressData>(
	'progress',
	progressSchema,
);
