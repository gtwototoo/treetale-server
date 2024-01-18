import mongoose from 'mongoose';

export interface IDeleteImages {
	_id: string;
	imageUrl: string;
	created: number;
}

const deleteImagesSchema = new mongoose.Schema<IDeleteImages>({
	imageUrl: {
		type: String,
		required: true,
	},
	created: {
		type: Number,
		default: Date.now,
	},
});

export const deleteImagesModel = mongoose.model<IDeleteImages>(
	'delete-images',
	deleteImagesSchema,
);
