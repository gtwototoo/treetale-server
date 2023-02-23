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
	/* session */

	fastify.get('/get-session', session.getSessionHandler);
	fastify.post('/use-session', session.useSessionHandler);

	// updates
	fastify.post('/user/update', user.updateHandler);

	/* session */

	/* auth */

	fastify.post('/sign-in', auth.signInHandler);
	fastify.post('/sign-up', auth.signUpHandler);
	fastify.post('/sign-out', auth.signOutHandler);

	/* auth */

	/* images */

	fastify.post('/images', images.uploadHandler);
	fastify.delete('/images', images.deleteHandler);

	/* images */

	/* story */

	fastify.put('/story/create', story.createHandler);
	fastify.post('/story/:id/edit', story.editHandler);
	fastify.delete('/story/:id', story.deleteHandler);

	// updates
	fastify.put('/story/:id/like', story.likeHandler);

	/* story */

	done();
}
