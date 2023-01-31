import type {
	FastifyError,
	FastifyInstance,
	FastifyServerOptions,
} from 'fastify';

import { auth, images } from './handlers/index.js';

export function routes(
	fastify: FastifyInstance,
	_: FastifyServerOptions,
	done: (err?: FastifyError) => void
) {
	fastify.post('/sign-in', auth.signInHandler);
	fastify.post('/sign-up', auth.signUpHandler);
	fastify.post('/sign-out', auth.signOutHandler);

	fastify.post('/images', images.uploadHandler);
	fastify.delete('/images', images.deleteHandler);

	done();
}
