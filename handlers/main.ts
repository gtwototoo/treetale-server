import type { FastifyReply, FastifyRequest } from 'fastify';
import type { FilterQuery } from 'mongoose';
import { pluralize } from 'pluralize-ru-ts';
import { STORY_PUBLIC } from '../constants.js';
import { storiesModel, type IStorySchema } from '../models/stories.js';
import { usersModel } from '../models/users.js';
import { loadUsers } from '../utils/load-users.js';
import { collapseValue } from '../utils/number.js';

interface ICategory {
	filter: FilterQuery<IStorySchema>;
	id: string;
	title: string;
}

interface IReadyCategory extends Omit<ICategory, 'filter'> {
	stories: Array<IStorySchema>;
}

const STORIES_LIMIT = 10;

const correctMetric = (
	id: string,
	value: number,
	one: string,
	two: string,
	five: string,
) => {
	const collapsed = collapseValue(value);
	const plural = pluralize(one, two, five);

	return {
		id,
		value: collapsed,
		title: plural(+(collapsed.match(/\d+/)?.[0] || 0)),
	};
};

const getStatistic = async () => {
	const totalStories = await storiesModel.aggregate([
		{
			$match: {
				status: 'published',
			},
		},
		{
			$group: {
				_id: null,
				totalLikes: { $sum: { $size: '$likes' } },
				totalStories: { $sum: 1 },
			},
		},
	]);
	const totalUsers = await usersModel.countDocuments();

	const metrics: Array<{ value: string; title: string }> = [
		correctMetric('users', totalUsers, 'читатель', 'читателя', 'читателей'),
		correctMetric(
			'likes',
			totalStories.length ? totalStories[0].totalLikes : 0,
			'лайк',
			'лайка',
			'лайков',
		),
		correctMetric(
			'stories',
			totalStories.length ? totalStories[0].totalStories : 0,
			'история',
			'истории',
			'историй',
		),
	];

	return metrics;
};

async function getHandler(
	_: FastifyRequest,
	reply: FastifyReply,
): Promise<void> {
	const categories: Array<ICategory> = [
		{
			id: 'news',
			title: 'Новинки',
			filter: {},
		},
		{
			id: 'dark_theme',
			title: 'Темная тема',
			filter: {
				darkTheme: true,
			},
		},
		{
			id: 'light_theme',
			title: 'Светлая тема',
			filter: {
				darkTheme: false,
			},
		},
	];

	const categoryStories: Array<IReadyCategory> = [];

	for (const { title, filter, id } of categories) {
		const stories = await storiesModel
			.find({
				status: 'published',
				...filter,
			})
			.select(STORY_PUBLIC)
			.skip(0)
			.limit(STORIES_LIMIT)
			.sort({
				created: 'desc',
			})
			.lean();

		if (!stories || !stories.length) continue;

		categoryStories.push({
			id,
			title,
			stories,
		});
	}

	const allStories = categoryStories.reduce(
		(acc: IStorySchema[], category) => [...acc, ...category.stories],
		[],
	);

	reply.send({
		error: false,
		message: {
			categories: categoryStories,
			authors: await loadUsers(allStories),
			statistic: await getStatistic(),
		},
	});
}

export const main = {
	getHandler,
};
