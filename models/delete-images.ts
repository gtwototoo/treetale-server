import mongoose from 'mongoose';

export interface IDeleteImages {
	_id: string;
	imageUrl: string;
	created: number;
}

export const deleteImagesModel = mongoose.model<IDeleteImages>(
	'delete-images',
	new mongoose.Schema<IDeleteImages>({
		imageUrl: {
			type: String,
			required: true,
		},
		created: {
			type: Number,
			default: Date.now,
		},
	}),
);
