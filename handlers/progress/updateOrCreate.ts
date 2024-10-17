import type { FastifyReply, FastifyRequest } from 'fastify';
import { useUser } from '../../hooks.js';

import find from 'lodash/find.js';
import last from 'lodash/last.js';
import type { ValidationError } from 'yup';
import { progressModel, type IProgress } from '../../models/progresses.js';
import { storiesModel } from '../../models/stories.js';
import { progressSchema } from '../../schemas/progress.js';
import { throwError } from '../../utils/error.js';

interface ParamsStoryId {
	Params: {
		storyId: string;
	};
}

interface BodyUpdateOrCreate extends ParamsStoryId {
	Body: {
		choiceId: number;
	};
}

export async function updateOrCreateHandler(
	request: FastifyRequest<BodyUpdateOrCreate>,
	reply: FastifyReply,
): Promise<void> {
	const { storyId } = request.params;
	const { choiceId } = request.body;
	const user = await useUser(request);

	if (!user) {
		return throwError(reply, 401);
	}

	try {
		await progressSchema.validate(request.body);
	} catch (error) {
		return throwError(reply, 400, (error as ValidationError).errors[0]);
	}

	const progress = await progressModel
		.findOne({
			resultId: null,
			storyId,
			readerId: user.userId,
		})
		.lean();

	const storyFilter: {
		storyId: string;
		version?: string;
	} = {
		storyId,
	};

	if (progress?.isArchived) {
		storyFilter.version = progress.version;
	}

	const story = await storiesModel.findOne(storyFilter).lean();

	if (!story) {
		return throwError(reply, 404, 'История не найдена');
	}

	const progressStages: IProgress[] = progress?.choices || [];

	if (progress) {
		const currentFrame = find(story.frames, {
			frameId: last(progressStages)?.nextFrameId,
		});

		if (!currentFrame) {
			return throwError(
				reply,
				401,
				'Блок в последнем варианте выбора не найден',
			);
		}

		const currentChoice = find(currentFrame.choices, { choiceId });

		if (!currentChoice?.frameId) {
			return throwError(reply, 401, 'У варианта выбора отсутствует блок');
		}

		await progressModel.updateOne(
			{
				resultId: null,
				readerId: user.userId,
				storyId: story.storyId,
			},
			{
				updated: Date.now(),
				$push: {
					choices: {
						frameId: currentFrame.frameId,
						choiceId,
						nextFrameId: currentChoice.frameId,
					},
				},
			},
		);
	} else {
		const currentFrame = story.frames[0];
		const currentChoice = find(currentFrame.choices, { choiceId });

		const newProgressId =
			((
				await progressModel.findOne(
					{},
					{},
					{
						sort: { progressId: -1 },
					},
				)
			)?.progressId || 0) + 1;

		if (!currentChoice?.frameId) {
			return throwError(reply, 401, 'У варианта выбора отсутствует блок');
		}

		progressStages.push({
			frameId: currentFrame.frameId,
			choiceId,
			nextFrameId: currentChoice.frameId,
		});

		await progressModel.create({
			progressId: newProgressId,
			readerId: user.userId,
			storyId: story.storyId,
			version: story.version,
			choices: progressStages,
		});
	}

	reply.send({
		error: false,
	});
}
