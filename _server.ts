import cookie from '@fastify/cookie';
import cors from '@fastify/cors';
import etag from '@fastify/etag';
import multipart from '@fastify/multipart';
import fastify from 'fastify';

import { isDevelopment } from './helpers.js';
import { routes } from './routes.js';

export const server = fastify({
	trustProxy: !isDevelopment,
});

server.setNotFoundHandler((_, reply) => {
	reply.status(404).send('');
});

server.setErrorHandler((err, _, reply) => {
	console.error(err);

	reply.status(500).send('');
});

server.register(cors, {
	origin: isDevelopment ? '*' : `${process.env.CLIENT_URL}`,
	credentials: true,
	preflightContinue: true,
});

server.register(etag, {
	weak: true,
});

server.register(cookie, {
	secret: process.env.COOKIE_SECRET,
});

server.register(multipart);

server.register(routes, {
	prefix: '/api/v1/',
});
