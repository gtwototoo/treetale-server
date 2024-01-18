import type { FilterQuery } from 'mongoose';
import { STORY_PUBLIC } from '../constants.js';
import { storiesModel, type IStorySchema } from '../models/stories.js';
import { usersModel } from '../models/users.js';
import { loadUsers } from '../utils/load-users.js';
import { collapseValue } from '../utils/number.js';
import { pluralize } from '../utils/text.js';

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
	value: number,
	gen: string,
	nom: string,
	plu: string,
) => {
	const collapsed = collapseValue(value);

	return [
		collapsed,
		pluralize(+(collapsed.match(/\d+/)?.[0] || 0), gen, nom, plu),
	];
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

	return [
		[
			'users',
			...correctMetric(totalUsers, 'читателей', 'читатель', 'читателя'),
		],
		[
			'likes',
			...correctMetric(
				totalStories[0].totalLikes,
				'лайков',
				'лайк',
				'лайка',
			),
		],
		[
			'stories',
			...correctMetric(
				totalStories[0].totalStories,
				'историй',
				'история',
				'истории',
			),
		],
	] as Array<['users' | 'stories' | 'likes', string, string]>;
};

async function getHandler() {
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

	return {
		categories: categoryStories,
		authors: await loadUsers(allStories),
		statistic: await getStatistic(),
	};
}

export const main = {
	getHandler,
};
