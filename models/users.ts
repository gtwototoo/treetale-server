import mongoose from 'mongoose';

export interface IUsers {
	_id: string;
	userId: number;
	sessionId: string | null;
	email: string;
	description: string | null;
	name: string;
	avatarId: string | null;
	created: number;
}

export const usersModel = mongoose.model<IUsers>(
	'users',
	new mongoose.Schema<IUsers>({
		userId: {
			type: Number,
			required: true,
		},
		sessionId: {
			type: String,
			default: null,
		},
		email: {
			type: String,
			required: true,
		},
		description: {
			type: String,
			default: null,
		},
		name: {
			type: String,
			required: true,
		},
		avatarId: {
			type: String,
			default: null,
		},
		created: {
			type: Number,
			default: Date.now,
		},
	})
);
