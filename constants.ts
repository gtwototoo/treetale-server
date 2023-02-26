import type { CookieSerializeOptions } from '@fastify/cookie';
import ms from 'ms';

import { isProduction } from './helpers.js';

export const UPLOAD_MAX_FILE_SIZE = 20971520; // 20mb

export const COOKIE_OPTIONS: CookieSerializeOptions = {
	httpOnly: true,
	maxAge: ms('365d'),
	path: '/',
	priority: 'high',
	sameSite: 'lax',
	secure: 'auto',
	signed: true,
};

if (isProduction) {
	const [, domain] = `${process.env.TREESTORY_CLIENT_URL}`.split('//');

	COOKIE_OPTIONS.domain = `.${domain}`;
}

export const AUTH_LINKS_CODE_LENGTH = 64;

export const STORIES_MAX_DRAFTS = 10;
