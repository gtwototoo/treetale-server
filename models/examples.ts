import mongoose from 'mongoose';

export interface IExamples {
	_id: string;
	text: string;
	created: number;
}

export const examplesModel = mongoose.model<IExamples>(
	'examples',
	new mongoose.Schema<IExamples>({
		text: {
			type: String,
			required: true,
		},
		created: {
			type: Number,
			default: Date.now,
		},
	})
);
