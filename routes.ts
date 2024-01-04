import type {
	FastifyError,
	FastifyInstance,
	FastifyServerOptions,
} from 'fastify';
import {
	auth,
	images,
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
	fastify.post('/user/subscribe', user.subscribeHandler);
	fastify.post('/user/unsubscribe', user.unsubscribeHandler);

	/* session */

	/* auth */

	fastify.post('/sign-in', auth.signInHandler);
	fastify.post('/sign-up', auth.signUpHandler);
	fastify.post('/sign-out', auth.signOutHandler);

	/* auth */

	/* images */

	fastify.post('/images', images.uploadImageHandler);
	fastify.delete('/images', images.deleteImageHandler);

	/* images */

	/* story */

	fastify.put('/story/create', story.createHandler);
	fastify.post('/story/:id/edit/:section', story.editHandler);
	fastify.delete('/story/:id', story.deleteHandler);
	fastify.post('/story/review/:id', story.reviewRequestHandler);
	fastify.post('/story/publish/:id', story.publishHandler);
	fastify.get('/story/search/:row', story.searchHandler);

	// updates
	fastify.put('/story/:id/like', story.likeHandler);

	/* story */

	fastify.post('/progress/:id', progress.updateOrCreateHandler);

	done();
}
