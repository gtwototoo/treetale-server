import type { FastifyReply, FastifyRequest } from 'fastify';

import type { ValidationError } from 'yup';
import { USER_WITHOUT_WORKSPACE } from '../constants.js';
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
import { pluralize } from '../utils/text.js';

interface IParamId {
	Params: {
		id: string;
	};
}

interface IParamName {
	Params: {
		name: string;
	};
}

interface IBodyUpdate {
	Body: {
		name: string;
		description: string | null;
		color: TRGB;
	};
}

async function subscribeHandler(
	request: FastifyRequest<IParamId>,
	reply: FastifyReply,
) {
	const user = await useUser(request);

	if (!user) {
		return throwError(reply, 401);
	}

	const id = +request.params.id;

	if (user.subscriptions.includes(id)) {
		return throwError(reply, 400, 'Вы уже подписаны на этого пользователя');
	}

	user.subscriptions.push(id);

	await user.save();

	reply.send({
		error: false,
	});
}

async function unsubscribeHandler(
	request: FastifyRequest<IParamId>,
	reply: FastifyReply,
) {
	const user = await useUser(request);

	if (!user) {
		return throwError(reply, 401);
	}

	const id = +request.params.id;

	const idKey = user.subscriptions.indexOf(id);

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
	request: FastifyRequest<IParamName>,
	reply: FastifyReply,
) {
	const { name } = request.params;

	const user: IUser | null = await usersModel
		.findOne({
			name,
		})
		.select({
			_id: 0,
			sessionId: 0,
		})
		.lean();

	if (!user) {
		return throwError(reply, 400, 'Пользователь не найден');
	}

	const stories = await storiesModel
		.find({
			userId: user.userId,
			status: 'published',
		})
		.select(USER_WITHOUT_WORKSPACE)
		.lean();

	return {
		stories,
		authors: [user],
	};
}

const correctMetric = (value: number, names: [string, string, string]) => {
	const collapsed = collapseValue(value);

	return [collapsed, pluralize(+(collapsed.match(/\d+/)?.[0] || 0), ...names)];
};

const getStatistic = async (user: IUser) => {
	const stories =
		(await storiesModel
			.find({
				userId: user.userId,
			})
			.select(USER_WITHOUT_WORKSPACE)
			.lean()) || [];

	const likes = stories.reduce((sum, { likes }) => sum + likes.length, 0);
	const subscribersCount = await usersModel.countDocuments({
		subscriptions: {
			$in: [user.userId],
		},
	});

	const metrics: Array<Array<string>> = [
		correctMetric(likes, ['лайков', 'лайк', 'лайка']),
		correctMetric(stories.length, ['историй', 'история', 'истории']),
		correctMetric(subscribersCount, [
			'подписчиков',
			'подписчик',
			'подписчика',
		]),
	];

	return metrics;
};

async function statsHandler(
	request: FastifyRequest<IParamName>,
	reply: FastifyReply,
) {
	const { name } = request.params;

	let user: IUser | null;

	if (name) {
		user = await usersModel
			.findOne({
				name,
			})
			.select({
				_id: 0,
				sessionId: 0,
			})
			.lean();
	} else {
		user = (await useUser(request))?.toObject() as IUser;
	}

	if (!user) {
		return throwError(reply, 404, 'Пользователь не найден');
	}

	return {
		user,
		statistic: await getStatistic(user),
	};
}

async function storiesHandler(
	request: FastifyRequest<{
		Params: {
			type: 'liked' | 'viewed' | 'created';
		};
	}>,
	reply: FastifyReply,
) {
	const user = await useUser(request);

	if (!user) {
		return throwError(reply, 401);
	}

	const { type } = request.params;

	let stories: Array<IStorySchema>;
	let progresses;
	let filter;

	switch (type) {
		case 'liked':
			stories = await storiesModel
				.find({
					likes: {
						$in: [user.userId],
					},
				})
				.select(USER_WITHOUT_WORKSPACE)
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
				.select(USER_WITHOUT_WORKSPACE)
				.lean();
			break;
		default:
			filter =
				user.role === 'admin' || user.role === 'moderator'
					? {
							$or: [{ userId: user.userId }, { status: 'review' }],
					  }
					: { userId: user.userId };

			stories = await storiesModel
				.find(filter)
				.select(USER_WITHOUT_WORKSPACE)
				.sort({
					created: 'desc',
				})
				.lean();
			break;
	}

	return {
		stories,
		authors: await loadUsers(stories),
	};
}

async function updateHandler(
	request: FastifyRequest<IBodyUpdate>,
	reply: FastifyReply,
) {
	const user = await useUser(request);

	if (!user) {
		return throwError(reply, 401);
	}

	try {
		await updateUserSchema.validate(request.body);
	} catch (error) {
		return throwError(reply, 400, (error as ValidationError).errors[0]);
	}

	const { name, description, color } = request.body;

	let changed = false;

	if (name) {
		const matchingUser = await usersModel.findOne({
			_id: {
				$ne: user._id,
			},
			name,
		});

		if (matchingUser) {
			return throwError(
				reply,
				409,
				'Никнейм уже используется другим пользователем',
			);
		}

		user.name = name;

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
