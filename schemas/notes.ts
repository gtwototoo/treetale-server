import { array, object, string } from 'yup';

const TEXT_MAX_LENGTH = 500;
const TEGS_MAX_COUNT = 12;
const TEGS_MAX_LENGTH = 32;

export const notesSchema = object({
	notes: array()
		.of(
			object({
				text: string().max(TEXT_MAX_LENGTH),
				tags: array().of(string().max(TEGS_MAX_LENGTH)).max(TEGS_MAX_COUNT),
			}),
		)
		.required(),
}).required();
