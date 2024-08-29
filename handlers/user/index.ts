import { getHandler } from './get.js';
import { statsHandler } from './stats.js';
import { storiesHandler } from './stories.js';
import { subscribeHandler } from './subscribe.js';
import { unsubscribeHandler } from './unsubscribe.js';
import { updateHandler } from './update.js';

export const user = {
	getHandler,
	statsHandler,
	storiesHandler,
	subscribeHandler,
	unsubscribeHandler,
	updateHandler,
};
