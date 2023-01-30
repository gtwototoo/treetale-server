import mongoose from 'mongoose';

export interface IAuthLinks {
	_id: string;
	email: string;
	code: string;
	expired: number;
	created: number;
}

export const authLinksModel = mongoose.model<IAuthLinks>(
	'auth-links',
	new mongoose.Schema<IAuthLinks>({
		email: {
			type: String,
			required: true,
		},
		code: {
			type: String,
			required: true,
		},
		expired: {
			type: Number,
			required: true,
		},
		created: {
			type: Number,
			default: Date.now,
		},
	})
);
