import type { FastifyReply, FastifyRequest } from 'fastify';
import Joi from 'joi';

import { useUser } from '../hooks.js';
import { ProgressModel } from '../models/progresses.js';

type TRequest = FastifyRequest<{
	Params: {
		storyId: string;
	};
	Body: {
		choiceId: number;
	};
}>;

const ProgressSchema = Joi.object({
	choiceId: Joi.number().integer().required(),
});

async function updateOrCreateHandler(request: TRequest, reply: FastifyReply) {
	const user = await useUser(request);

	if (!user) {
		reply.code(401).send({
			error: true,
		});

		return;
	}

	const { error } = ProgressSchema.validate(request.body);

	if (error) {
		reply.code(400).send({
			error: true,
			message: error.message,
		});

		return;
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
