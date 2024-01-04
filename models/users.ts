import mongoose from 'mongoose';
import { DEFAULT_COLOR } from '../constants.js';
import type { TRGB } from '../utils/contrast.js';

type IUserRole = 'member' | 'admin' | 'moderator';

export interface IUser {
	_id: string;
	userId: number;
	sessionId: string | null;
	imageUrl: string | null;
	email: string;
	name: string;
	role: IUserRole;
	color: TRGB;
	description: string | null;
	created: number;
	subscriptions: Array<number>;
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
