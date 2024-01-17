import { number, object } from 'yup';

export const progressSchema = object({
	choiceId: number().integer().required(),
}).required();
