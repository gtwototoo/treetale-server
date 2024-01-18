import mongoose from 'mongoose';
import ms from 'ms';

export interface IAuthLinks {
	_id: string;
	email: string;
	code: string;
	expired: number;
	created: number;
}

const authLinksSchema = new mongoose.Schema<IAuthLinks>({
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
		default: () => Date.now() + ms('1h'),
	},
	created: {
		type: Number,
		default: Date.now,
	},
});

export const authLinksModel = mongoose.model<IAuthLinks>(
	'auth-links',
	authLinksSchema,
);
