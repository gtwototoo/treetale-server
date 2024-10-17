import type { FastifyReply, FastifyRequest } from 'fastify';
import { useUser } from '../../hooks.js';

import { progressModel } from '../../models/progresses.js';
import { throwError } from '../../utils/error.js';

interface ParamsStoryId {
	Params: {
		storyId: string;
	};
}

export async function deleteHandler(
	request: FastifyRequest<ParamsStoryId>,
	reply: FastifyReply,
): Promise<void> {
	const { storyId } = request.params;
	const user = await useUser(request);

	if (!user) {
		return throwError(reply, 401);
	}

	const progressInfo = {
		readerId: user.userId,
		storyId,
		resultId: null,
	};

	const progress = await progressModel.findOne(progressInfo);

	if (!progress) {
		return throwError(reply, 404, 'Прогресс не найден');
	}

	await progress.deleteOne();

	reply.send({
		error: false,
	});
}
