import mongoose from 'mongoose';

export interface IUsers {
	_id: string;
	userId: number;
	sessionId: string | null;
	email: string;
	nickname: string;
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
		nickname: {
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
