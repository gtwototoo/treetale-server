import mongoose from 'mongoose';

export interface IUsers {
	_id: string;
	userId: number;
	sessionId: string;
	email: string;
	nickname: string;
	avatarId: string;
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
			required: true,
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
			required: true,
		},
		created: {
			type: Number,
			default: Date.now,
		},
	})
);
