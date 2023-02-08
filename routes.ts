import type {
	FastifyError,
	FastifyInstance,
	FastifyServerOptions,
} from 'fastify';

import { auth, images, session, story, user } from './handlers/index.js';

export function routes(
	fastify: FastifyInstance,
	_: FastifyServerOptions,
	done: (err?: FastifyError) => void
) {
	fastify.get('/get-session', session.getSessionHandler);
	fastify.post('/use-session', session.useSessionHandler);

	fastify.post('/user/update', user.updateHandler);

	fastify.post('/sign-in', auth.signInHandler);
	fastify.post('/sign-up', auth.signUpHandler);
	fastify.post('/sign-out', auth.signOutHandler);

	fastify.post('/images', images.uploadHandler);
	fastify.delete('/images', images.deleteHandler);

	fastify.put('/story/create', story.createHandler);
	fastify.post('/story/:id/edit', story.editHandler);
	fastify.delete('/story/:id', story.deleteHandler);
	fastify.put('/story/:id/like', story.likeHandler);

	done();
}
