import cookie from '@fastify/cookie';
import cors from '@fastify/cors';
import etag from '@fastify/etag';
import multipart from '@fastify/multipart';
import fastify from 'fastify';

import { UPLOAD_MAX_FILE_SIZE } from './constants.js';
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

	reply.status(reply.statusCode).send('');
});

server.register(cors, {
	origin: `${process.env.CLIENT_URL}`,
	credentials: true,
	preflightContinue: true,
});

server.register(etag, {
	weak: true,
});

server.register(cookie, {
	secret: process.env.COOKIE_SECRET,
});

server.register(multipart, {
	limits: {
		fileSize: UPLOAD_MAX_FILE_SIZE,
	},
});

server.register(routes, {
	prefix: '/v1/',
});
