import mongoose from 'mongoose';

import { server } from './_server.js';
import { isDevelopment } from './helpers.js';

const MONGODB_URI = process.env.MONGODB_URI;

if (!MONGODB_URI) {
	throw new Error('Please define the MONGODB_URI environment variable');
}

const port = +`${process.env.PORT}`;

async function main() {
	await mongoose.connect(`${MONGODB_URI}`, {
		autoIndex: isDevelopment,
	});

	console.info('mongodb connected');

	await server.listen({
		port,
		host: '::',
	});

	console.info(`server started on port ${port}`);

	await import('./cron.js');
}

main();
