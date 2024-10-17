import mongoose from 'mongoose';
import { frameSchema, type IStoryFrame } from './stories.js';

export interface IProgress {
	choiceId: number;
	frameId: number;
	nextFrameId: number;
}

export interface IProgressData {
	progressId: number;
	storyId: number;
	version: string;
	readerId: number;
	choices: IProgress[];
	isArchived: boolean;
	resultId?: number;
	endFrame?: IStoryFrame;
	started?: number;
	updated?: number;
}

const progressSchema = new mongoose.Schema<IProgressData>(
	{
		progressId: {
			type: Number,
			required: true,
		},
		resultId: {
			type: Number,
		},
		endFrame: frameSchema,
		storyId: Number,
		readerId: Number,
		choices: Array,
		isArchived: {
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
