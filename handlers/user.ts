import type { FastifyReply, FastifyRequest } from 'fastify';

import { pluralize } from 'pluralize-ru-ts';
import type { ValidationError } from 'yup';
import { STORY_PUBLIC, USER_PUBLIC } from '../constants.js';
import { useUser } from '../hooks.js';
import {
	storiesModel,
	usersModel,
	type IStorySchema,
	type IUser,
} from '../models/index.js';
import { progressModel } from '../models/progresses.js';
import { updateUserSchema } from '../schemas/user.js';
import type { TRGB } from '../utils/contrast.js';
import { throwError } from '../utils/error.js';
import { loadUsers } from '../utils/load-users.js';
import { collapseValue } from '../utils/number.js';

interface IParamsUserId {
	Params: {
		userId: string;
	};
}

interface IParamsName {
	Params: {
		linkName: string;
	};
}

interface IBodyUpdate {
	Body: {
		name: string;
		description: string | null;
		color: TRGB;
		linkName: string;
	};
}

async function subscribeHandler(
	request: FastifyRequest<IParamsUserId>,
	reply: FastifyReply,
): Promise<void> {
	const user = await useUser(request);

	if (!user) {
		return throwError(reply, 401);
	}

	const userId = +request.params.userId;

	if (user.subscriptions.includes(userId)) {
		return throwError(reply, 400, 'Вы уже подписаны на этого пользователя');
	}

	user.subscriptions.push(userId);

	await user.save();

	reply.send({
		error: false,
	});
}

async function unsubscribeHandler(
	request: FastifyRequest<IParamsUserId>,
	reply: FastifyReply,
): Promise<void> {
	const user = await useUser(request);

	if (!user) {
		return throwError(reply, 401);
	}

	const userId = +request.params.userId;
	const idKey = user.subscriptions.indexOf(userId);

	if (idKey === -1) {
		return throwError(reply, 400, 'Вы не подписаны на этого пользователя');
	}

	user.subscriptions.splice(idKey, 1);

	await user.save();

	reply.send({
		error: false,
	});
}

async function getHandler(
	request: FastifyRequest<IParamsName>,
	reply: FastifyReply,
): Promise<void> {
	const { linkName } = request.params;

	const user: IUser | null = await usersModel
		.findOne({
			linkName,
		})
		.select(USER_PUBLIC)
		.lean();

	if (!user) {
		return throwError(reply, 400, 'Пользователь не найден');
	}

	const stories = await storiesModel
		.find({
			userId: user.userId,
			status: 'published',
		})
		.select(STORY_PUBLIC)
		.lean();

	reply.send({
		error: false,
		message: {
			stories,
			authors: [user],
		},
	});
}

const correctMetric = (
	value: number,
	one: string,
	two: string,
	five: string,
) => {
	const collapsed = collapseValue(value);
	const plural = pluralize(one, two, five);

	return [collapsed, plural(+(collapsed.match(/\d+/)?.[0] || 0))];
};

const getStatistic = async (user: IUser) => {
	const stories =
		(await storiesModel
			.find({
				userId: user.userId,
			})
			.select(STORY_PUBLIC)
			.lean()) || [];

	const likes = stories.reduce((sum, { likes }) => sum + likes.length, 0);
	const subscribersCount = await usersModel.countDocuments({
		subscriptions: {
			$in: [user.userId],
		},
	});

	const metrics: Array<Array<string>> = [
		correctMetric(likes, 'лайк', 'лайка', 'лайков'),
		correctMetric(stories.length, 'история', 'истории', 'историй'),
		correctMetric(subscribersCount, 'читатель', 'читателя', 'читателей'),
	];

	return metrics;
};

async function statsHandler(
	request: FastifyRequest<IParamsName>,
	reply: FastifyReply,
): Promise<void> {
	const { linkName } = request.params;

	let user: IUser | null;

	if (linkName) {
		user = await usersModel
			.findOne({
				linkName,
			})
			.select(USER_PUBLIC)
			.lean();
	} else {
		user = (await useUser(request))?.toObject() as IUser;
	}

	if (!user) {
		return throwError(reply, 404, 'Пользователь не найден');
	}

	reply.send({
		error: false,
		message: {
			user,
			statistic: await getStatistic(user),
		},
	});
}

async function storiesHandler(
	request: FastifyRequest<{
		Querystring: {
			type: 'liked' | 'viewed' | 'created' | 'moderated';
		};
	}>,
	reply: FastifyReply,
): Promise<void> {
	const user = await useUser(request);

	if (!user) {
		return throwError(reply, 401);
	}

	let stories: Array<IStorySchema>;
	let progresses;

	switch (request.query.type) {
		case 'moderated':
			if (user.role !== 'admin' && user.role !== 'moderator') {
				return;
			}

			stories = await storiesModel
				.find({ status: 'review' })
				.select(STORY_PUBLIC)
				.sort({
					created: 'desc',
				})
				.lean();
			break;
		case 'liked':
			stories = await storiesModel
				.find({
					likes: {
						$in: [user.userId],
					},
				})
				.select(STORY_PUBLIC)
				.lean();
			break;
		case 'viewed':
			progresses = await progressModel
				.find({
					readerId: user.userId,
				})
				.select({
					_id: 0,
				})
				.lean();

			stories = await storiesModel
				.find({
					storyId: {
						$in: progresses.map(({ storyId }) => storyId),
					},
				})
				.select(STORY_PUBLIC)
				.lean();
			break;
		default:
			stories = await storiesModel
				.find({ userId: user.userId })
				.select(STORY_PUBLIC)
				.sort({
					created: 'desc',
				})
				.lean();
			break;
	}

	reply.send({
		error: false,
		message: {
			stories,
			authors: await loadUsers(stories),
		},
	});
}

async function updateHandler(
	request: FastifyRequest<IBodyUpdate>,
	reply: FastifyReply,
): Promise<void> {
	const user = await useUser(request);

	if (!user) {
		return throwError(reply, 401);
	}

	try {
		await updateUserSchema.validate(request.body);
	} catch (error) {
		return throwError(reply, 400, (error as ValidationError).errors[0]);
	}

	const { name, description, color, linkName } = request.body;

	let changed = false;

	if (linkName) {
		const matchingUser = await usersModel.findOne({
			_id: {
				$ne: user._id,
			},
			linkName,
		});

		if (matchingUser) {
			return throwError(
				reply,
				409,
				'Никнейм уже используется другим пользователем',
			);
		}

		user.linkName = linkName;

		changed = true;
	}

	if (description) {
		user.description = description;

		changed = true;
	}

	if (color) {
		user.color = color;

		changed = true;
	}

	if (name) {
		user.name = name;

		changed = true;
	}

	if (changed) {
		await user.save();
	}

	reply.send({
		error: false,
	});
}

export const user = {
	updateHandler,
	subscribeHandler,
	unsubscribeHandler,
	getHandler,
	storiesHandler,
	statsHandler,
};
