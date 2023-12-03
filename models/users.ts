import { DEFAULT_COLOR } from '../constants.js';
import type { TRGB } from '../utils/contrast.js';
import mongoose from 'mongoose';

export interface IUsers {
	_id: string;
	userId: number;
	sessionId: string | null;
	imageUrl: string | null;
	email: string;
	name: string;
	color: TRGB;
	description: string | null;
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
		created: {
			type: Number,
			default: Date.now,
		},
	}),
);
