import type { FastifyReply, FastifyRequest } from 'fastify';

import { ProgressModel } from '../models/progresses.js';
import { ProgressSchema } from '../schemas/progress.js';
import { throwError } from '../utils/error.js';
import { useUser } from '../hooks.js';

type TRequest = FastifyRequest<{
	Params: {
		storyId: string;
	};
	Body: {
		choiceId: number;
	};
}>;

async function updateOrCreateHandler(request: TRequest, reply: FastifyReply) {
	const user = await useUser(request);

	if (!user) {
		return throwError(reply, 401);
	}

	const { error } = ProgressSchema.validate(request.body);

	if (error) {
		return throwError(reply, 400, error.message);
	}

	const { choiceId } = request.body;

	const newProgress = {
		readerId: user.userId,
		storyId: +request.params.storyId,
	};

	await ProgressModel.updateOne(
		newProgress,
		{
			$setOnInsert: newProgress,
			$push: { choices: choiceId },
		},
		{ upsert: true },
	);

	reply.send({
		error: false,
	});
}

export const progress = {
	updateOrCreateHandler,
};
