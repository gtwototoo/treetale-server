import type { FastifyReply, FastifyRequest } from 'fastify';
import { useStory, useUser } from '../hooks.js';

import { ProgressModel, type IProgress } from '../models/progresses.js';
import { ProgressSchema } from '../schemas/progress.js';
import { throwError } from '../utils/error.js';
import { getChoiceFromId, getFrameFromId } from '../utils/index.js';

interface IUpdateOrCreate {
	Params: {
		id: string;
	};
	Body: {
		choiceId: number;
	};
}

async function updateOrCreateHandler(
	request: FastifyRequest<IUpdateOrCreate>,
	reply: FastifyReply,
) {
	const user = await useUser(request);

	if (!user) {
		return throwError(reply, 401);
	}

	const { error } = ProgressSchema.validate(request.body);

	if (error) {
		return throwError(reply, 400, error.message);
	}

	const { choiceId } = request.body;

	const story = await useStory(request);

	if (!story) {
		return throwError(reply, 404, 'История не найдена');
	}

	const progressInfo = {
		readerId: user.userId,
		storyId: story.storyId,
		version: story.version,
	};

	const progress = await ProgressModel.findOne(progressInfo);

	if (!progress) {
		const choice = getChoiceFromId(story.frames[0], choiceId);

		if (!choice?.frameId) {
			return throwError(reply, 401, 'У варианта выбора отсутствует фрейм');
		}

		const progressStages: Array<IProgress> = [
			{
				frameId: story.frames[0].frameId,
				choiceId,
				nextFrameId: choice.frameId,
			},
		];

		await ProgressModel.create({
			...progressInfo,
			choices: progressStages,
		});
	} else {
		const progressStages: Array<IProgress> = progress.toObject().choices;

		const frame = getFrameFromId(
			story.frames,
			progressStages[progressStages.length - 1].nextFrameId,
		);

		if (!frame) {
			return throwError(
				reply,
				401,
				'Фрейм в последнем варианте выбора не найден',
			);
		}

		const choice = getChoiceFromId(frame, choiceId);

		if (!choice?.frameId) {
			return throwError(reply, 401, 'У варианта выбора отсутствует фрейм');
		}

		await ProgressModel.updateOne(progressInfo, {
			$push: {
				choices: {
					frameId: frame.frameId,
					choiceId,
					nextFrameId: choice.choiceId,
				},
			},
		});
	}

	reply.send({
		error: false,
	});
}

export const progress = {
	updateOrCreateHandler,
};
