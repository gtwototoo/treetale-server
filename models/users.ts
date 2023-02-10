import mongoose from 'mongoose';

export interface IUsers {
	_id: string;
	userId: number;
	sessionId: string | null;
	email: string;
	name: string;
	color: Array<number>;
	description: string | null;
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
		name: {
			type: String,
			default: null,
		},
		description: {
			type: String,
			default: null,
		},
		color: [
			{
				_id: false,
				type: Number,
				required: true,
			},
		],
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
