import mongoose from 'mongoose';

import { isDevelopment } from './helpers.js';

const MONGODB_URI = process.env.MONGODB_URI;

if (!MONGODB_URI) {
	throw new Error('Please define the MONGODB_URI environment variable');
}

async function main() {
	await mongoose.connect(`${MONGODB_URI}`, {
		autoIndex: isDevelopment,
	});

	console.log('mongodb connected');

	console.log(process.env.EXAMPLE);
}

main();
