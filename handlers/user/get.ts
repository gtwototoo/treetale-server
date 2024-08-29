import type { FastifyReply, FastifyRequest } from 'fastify';

import { STORY_PUBLIC, USER_PUBLIC } from '../../constants.js';
import { storiesModel, usersModel, type IUser } from '../../models/index.js';
import { throwError } from '../../utils/error.js';

interface ParamsName {
	Params: {
		linkName: string;
	};
}

export async function getHandler(
	request: FastifyRequest<ParamsName>,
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
