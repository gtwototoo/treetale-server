import { deleteHandler } from './delete.js';
import { getHandler } from './get.js';
import { updateOrCreateHandler } from './updateOrCreate.js';

export const progress = {
	getHandler,
	deleteHandler,
	updateOrCreateHandler,
};
