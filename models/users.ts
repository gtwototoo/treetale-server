import mongoose from 'mongoose';
import { DEFAULT_COLOR } from '../constants.js';
import type { TRGB } from '../utils/contrast.js';

export interface IUser {
	_id: string;
	userId: number;
	sessionId: string | null;
	imageUrl: string | null;
	email: string;
	name: string;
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
