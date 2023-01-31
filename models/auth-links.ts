import mongoose from 'mongoose';
import ms from 'ms';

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
		// TODO: add cron
		expired: {
			type: Number,
			default: () => Date.now() + ms('1h'),
		},
		created: {
			type: Number,
			default: Date.now,
		},
	})
);
