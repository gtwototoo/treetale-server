import type { CookieSerializeOptions } from '@fastify/cookie';
import ms from 'ms';

export const COOKIE_OPTIONS: CookieSerializeOptions = {
	httpOnly: true,
	maxAge: ms('365d'),
	path: '/',
	priority: 'high',
	sameSite: 'lax',
	secure: 'auto',
	signed: true,
};

export const AUTH_LINKS_CODE_LENGTH = 64;
