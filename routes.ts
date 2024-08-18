import type {
	FastifyError,
	FastifyInstance,
	FastifyServerOptions,
} from 'fastify';
import {
	auth,
	main,
	progress,
	s3,
	session,
	story,
	user,
} from './handlers/index.js';

export function routes(
	fastify: FastifyInstance,
	_: FastifyServerOptions,
	done: (err?: FastifyError) => void,
) {
	fastify.post('/users/:userId/subscribe', user.subscribeHandler);
	fastify.post('/users/:userId/unsubscribe', user.unsubscribeHandler);
	fastify.get('/users/:linkName/stories', user.getHandler);
	fastify.get('/users/:linkName/stats', user.statsHandler);

	fastify.post('/me/update', user.updateHandler);
	fastify.post('/me/session', session.useSessionHandler);
	fastify.get('/me/stats', user.statsHandler);
	fastify.get('/me/stories', user.storiesHandler);
	fastify.get('/me/session', session.getSessionHandler);

	fastify.post('/sign-in', auth.signInHandler);
	fastify.post('/sign-up', auth.signUpHandler);
	fastify.post('/sign-out', auth.signOutHandler);

	fastify.get('/main', main.getHandler);

	fastify.post('/files', s3.uploadFileHandler);
	fastify.delete('/files', s3.deleteFileHandler);

	fastify.post('/stories/:storyId/update', story.editHandler);
	fastify.delete('/stories/:storyId', story.deleteHandler);
	fastify.get('/stories/:storyId', story.getHandler);
	fastify.get('/stories/search', story.searchHandler);
	fastify.put('/stories/:storyId/like', story.likeHandler);
	fastify.put('/stories/:storyId/review', story.reviewRequestHandler);
	fastify.put('/stories/:storyId/publish', story.publishHandler);
	fastify.put('/stories/create', story.createHandler);

	fastify.post('/progress/:storyId', progress.updateOrCreateHandler);
	fastify.get('/progress/:storyId', progress.getHandler);
	fastify.delete('/progress/:storyId', progress.deleteHandler);

	done();
}
