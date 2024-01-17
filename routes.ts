import type {
	FastifyError,
	FastifyInstance,
	FastifyServerOptions,
} from 'fastify';
import {
	auth,
	images,
	main,
	progress,
	session,
	story,
	user,
} from './handlers/index.js';

export function routes(
	fastify: FastifyInstance,
	_: FastifyServerOptions,
	done: (err?: FastifyError) => void,
) {
	/* session */

	fastify.get('/session', session.getSessionHandler);
	fastify.post('/session', session.useSessionHandler);

	// updates
	fastify.post('/user/update', user.updateHandler);

	// subscribes
	fastify.post('/user/subscribe/:id', user.subscribeHandler);
	fastify.post('/user/unsubscribe/:id', user.unsubscribeHandler);
	fastify.get('/user/get/:name', user.getHandler);
	fastify.get('/user/stories/:type', user.storiesHandler);
	fastify.get('/user/stats/:name', user.statsHandler);

	/* session */

	/* auth */
	fastify.post('/sign-in', auth.signInHandler);
	fastify.post('/sign-up', auth.signUpHandler);
	fastify.post('/sign-out', auth.signOutHandler);
	/* auth */

	fastify.get('/main', main.getHandler);

	/* images */

	fastify.post('/images', images.uploadImageHandler);
	fastify.delete('/images', images.deleteImageHandler);

	/* images */

	/* story */

	fastify.put('/story/create', story.createHandler);
	fastify.post('/story/:id/edit/:section', story.editHandler);
	fastify.delete('/story/:id', story.deleteHandler);
	fastify.get('/story/:id', story.getHandler);
	fastify.post('/story/review/:id', story.reviewRequestHandler);
	fastify.post('/story/publish/:id', story.publishHandler);
	fastify.get('/story/search/', story.searchHandler);

	// updates
	fastify.put('/story/:id/like', story.likeHandler);

	/* story */

	fastify.post('/progress/:id', progress.updateOrCreateHandler);
	fastify.get('/progress/:id', progress.getHandler);

	done();
}
