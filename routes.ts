import type {
	FastifyError,
	FastifyInstance,
	FastifyServerOptions,
} from 'fastify';
import {
	auth,
	main,
	progress,
	results,
	s3,
	session,
	stories,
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
	fastify.get('/me/stats', user.statsHandler);
	fastify.get('/me/stories', user.storiesHandler);

	fastify.post('/session', session.useHandler);
	fastify.get('/session', session.getHandler);

	fastify.post('/signin', auth.signInHandler);
	fastify.post('/signup', auth.signUpHandler);
	fastify.post('/signout', auth.signOutHandler);

	fastify.get('/main', main.getHandler);

	fastify.post('/files', s3.uploadHandler);
	fastify.delete('/files', s3.deleteHandler);

	fastify.post('/stories/:storyId/update/:section', story.updateHandler);
	fastify.delete('/stories/:storyId', story.deleteHandler);
	fastify.get('/stories/:storyId', story.getHandler);
	fastify.put('/stories/:storyId/like', story.likeHandler);
	fastify.put('/stories/:storyId/review', story.reviewRequestHandler);
	fastify.put('/stories/:storyId/publish', story.publishHandler);
	fastify.put('/stories/:storyId/unpublish', story.unpublishHandler);

	fastify.put('/stories/create', stories.createHandler);
	fastify.get('/stories/search', stories.searchHandler);

	fastify.post('/progress/:storyId', progress.updateOrCreateHandler);
	fastify.get('/progress/:storyId', progress.getHandler);
	fastify.delete('/progress/:storyId', progress.deleteHandler);

	fastify.get('/results/:resultId', results.getHandler);
	fastify.post('/results/:progressId/end', results.setEndHandler);

	done();
}
