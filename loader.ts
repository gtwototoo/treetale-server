import nextEnv from '@next/env';
import { isDevelopment } from './utils/index.js';

process.on('uncaughtException', (err) => {
	console.error(err);
});

async function loader() {
	nextEnv.loadEnvConfig(process.cwd(), isDevelopment);

	await import('./index.js');
}

loader();
