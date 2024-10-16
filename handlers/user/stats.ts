import type { FastifyReply, FastifyRequest } from 'fastify';

import { pluralize } from 'pluralize-ru-ts';
import { STORY_PUBLIC, USER_PUBLIC } from '../../constants.js';
import { useUser } from '../../hooks.js';
import { storiesModel, usersModel, type IUser } from '../../models/index.js';
import { throwError } from '../../utils/error.js';
import { collapseValue } from '../../utils/number.js';

interface ParamsName {
	Params: {
		linkName: string;
	};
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
				status: 'current',
			})
			.select(STORY_PUBLIC)
			.lean()) || [];

	const likes = stories.reduce((sum, { likes }) => sum + likes.length, 0);
	const subscribersCount = await usersModel.countDocuments({
		subscriptions: {
			$in: [user.userId],
		},
	});

	const metrics: string[][] = [
		correctMetric(likes, 'лайк', 'лайка', 'лайков'),
		correctMetric(stories.length, 'история', 'истории', 'историй'),
		correctMetric(subscribersCount, 'читатель', 'читателя', 'читателей'),
	];

	return metrics;
};

export async function statsHandler(
	request: FastifyRequest<ParamsName>,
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
