import { array, number } from 'yup';

export const colorSchema = array()
	.of(number().integer().min(0).max(255))
	.length(3)
	.required();
