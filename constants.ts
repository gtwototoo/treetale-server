import type { CookieSerializeOptions } from '@fastify/cookie';
import ms from 'ms';
import type { TRGB } from './utils/contrast.js';
import { isProduction } from './utils/index.js';

export const UPLOAD_MAX_FILE_SIZE = 20971520; // 20mb

export const DEFAULT_COLOR: TRGB = [254, 215, 170];

export const USER_PUBLIC = {
	_id: 0,
	sessionId: 0,
	email: 0,
	role: 0,
};

export const STORY_PUBLIC = {
	_id: 0,
	zoom: 0,
	offset: 0,
	frames: 0,
	vars: 0,
	notes: 0,
};

export const COOKIE_OPTIONS: CookieSerializeOptions = {
	httpOnly: true,
	maxAge: ms('365d'),
	path: '/',
	sameSite: 'lax',
	secure: 'auto',
	signed: true,
};

if (isProduction) {
	const [, domain] = `${process.env.TREETALE_CLIENT_URL}`.split('//');

	COOKIE_OPTIONS.domain = `.${domain}`;
}

export const AUTH_LINKS_CODE_LENGTH = 64;

export const STORIES_MAX_DRAFTS = 10;

export const FORMAT_LIST = ['canvas', 'frames', 'novella'] as const;

export const GENRES_LIST = [
	'horror',
	'humor',
	'adventure',
	'fantastic',
	'historical',
	'action',
	'fantasy',
	'romance',
	'detective',
	'thriller',
	'adult',
	'drama',
] as const;
