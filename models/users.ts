import mongoose from 'mongoose';
import { DEFAULT_COLOR } from '../constants.js';
import type { TRGB } from '../utils/contrast.js';

type IUserRole = 'member' | 'admin' | 'moderator';

export interface IUserPublic {
	userId: number;
	color: TRGB;
	description: string | null;
	created: number;
	subscriptions: Array<number>;
	name: string;
	imageUrl: string | null;
}
export interface IUser extends IUserPublic {
	_id: string;
	sessionId: string | null;
	email: string;
	role: IUserRole;
}

export const usersModel = mongoose.model<IUser>(
	'users',
	new mongoose.Schema<IUser>({
		userId: {
			type: Number,
			required: true,
		},
		sessionId: {
			type: String,
			default: null,
		},
		imageUrl: {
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
		role: {
			type: String,
			default: 'member',
		},
		description: {
			type: String,
			default: null,
		},
		color: {
			type: [
				{
					_id: false,
					type: Number,
					required: true,
				},
			],
			default: DEFAULT_COLOR,
		},
		subscriptions: {
			type: [
				{
					_id: false,
					type: Number,
					required: true,
				},
			],
			default: [],
		},
		created: {
			type: Number,
			default: Date.now,
		},
	}),
);
