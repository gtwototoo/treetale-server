import type {
	FastifyError,
	FastifyInstance,
	FastifyServerOptions,
} from 'fastify';

import { images } from './handlers/index.js';

export function routes(
	fastify: FastifyInstance,
	_: FastifyServerOptions,
	done: (err?: FastifyError) => void
) {
	fastify.post('/images', images.uploadHandler);
	fastify.delete('/images', images.deleteHandler);

	done();
}
