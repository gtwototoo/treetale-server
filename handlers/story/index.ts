import { deleteHandler } from './delete.js';
import { getHandler } from './get.js';
import { likeHandler } from './like.js';
import { publishHandler } from './publish.js';
import { reviewRequestHandler } from './reviewRequest.js';
import { unpublishHandler } from './unpublish.js';
import { updateHandler } from './update.js';

export const story = {
	deleteHandler,
	getHandler,
	likeHandler,
	publishHandler,
	reviewRequestHandler,
	updateHandler,
	unpublishHandler,
};
