import mongoose from 'mongoose';

import { isDevelopment } from './helpers.js';
import { server } from './_server.js';

const MONGODB_URI = process.env.MONGODB_URI;

if (!MONGODB_URI) {
	throw new Error('Please define the MONGODB_URI environment variable');
}

const port = +`${process.env.PORT}`;

async function main() {
	await mongoose.connect(`${MONGODB_URI}`, {
		autoIndex: isDevelopment,
	});

	console.log('mongodb connected');

	await server.listen({
		port,
		host: '::',
	});

	console.log(`server started on port ${port}`);

	await import('./cron.js');
}

main();
