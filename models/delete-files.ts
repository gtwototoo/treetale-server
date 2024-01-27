import mongoose from 'mongoose';

export interface IDeleteFiles {
	_id: string;
	fileUrl: string;
	created: number;
}

const deleteFilesSchema = new mongoose.Schema<IDeleteFiles>({
	fileUrl: {
		type: String,
		required: true,
	},
	created: {
		type: Number,
		default: Date.now,
	},
});

export const deleteFilesModel = mongoose.model<IDeleteFiles>(
	'delete-files',
	deleteFilesSchema,
);
