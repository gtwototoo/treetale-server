import type { CookieSerializeOptions } from '@fastify/cookie';
import ms from 'ms';
import type { IStorySchema } from './models/stories.js';
import type { IUser } from './models/users.js';
import type { TRGB } from './utils/contrast.js';
import { isProduction } from './utils/index.js';

export const UPLOAD_MAX_FILE_SIZE = 20971520; // 20mb

export const DEFAULT_COLOR: TRGB = [254, 215, 170];

export const USER_PUBLIC: Partial<{
	[key in keyof IUser]: number;
}> = {
	userId: 1,
	color: 1,
	description: 1,
	created: 1,
	subscriptions: 1,
	name: 1,
	imageUrl: 1,
	linkName: 1,
};

export const STORY_PUBLIC: Partial<{
	[key in keyof IStorySchema]: number;
}> = {
	storyId: 1,
	title: 1,
	userId: 1,
	version: 1,
	imageUrl: 1,
	description: 1,
	tags: 1,
	color: 1,
	format: 1,
	genre: 1,
	status: 1,
	darkTheme: 1,
	likes: 1,
	created: 1,
	updated: 1,
	published: 1,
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
