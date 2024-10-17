import type { FastifyReply, FastifyRequest } from 'fastify';
import find from 'lodash/find.js';
import last from 'lodash/last.js';
import { STORY_PUBLIC } from '../../constants.js';
import { useUser } from '../../hooks.js';
import { progressModel, type IProgress } from '../../models/progresses.js';
import { storiesModel, type IStoryFrame } from '../../models/stories.js';
import { throwError } from '../../utils/error.js';

interface ParamsProgressId {
	Params: {
		progressId: string;
	};
}

const getProgressDocument = async (progressId: string, readerId: number) => {
	if (!progressId) {
		return null;
	}

	return await progressModel.findOne({
		progressId,
		readerId,
	});
};

const getEndFrame = (frames: IStoryFrame[], progressStages: IProgress[]) => {
	const lastFrameId = last(progressStages)?.nextFrameId;
	const frame = find(frames, { frameId: lastFrameId });

	if (!frame || frame?.choices.length) {
		return null;
	}

	return frame;
};

export async function setEndHandler(
	request: FastifyRequest<ParamsProgressId>,
	reply: FastifyReply,
) {
	const { progressId } = request.params;
	const user = await useUser(request);

	if (!user) {
		return throwError(reply, 401);
	}

	const progress = await getProgressDocument(progressId, user.userId);

	if (!progress) {
		return throwError(reply, 404, 'Прогресс не найден');
	}

	const story = await storiesModel
		.findOne({
			storyId: progress.storyId,
			version: progress.version,
		})
		.select({ ...STORY_PUBLIC, vars: 1, frames: 1 })
		.lean();

	if (!story) {
		return throwError(reply, 404, 'История не найдена');
	}

	const endFrame = getEndFrame(story.frames, progress.choices);

	if (!endFrame) {
		return throwError(reply, 404, 'История не завершена');
	}

	const resultId = progress.storyId + Date.now();

	progress.resultId = resultId;
	progress.endFrame = endFrame;

	await progress.save();

	reply.send({
		error: false,
		message: {
			resultId,
		},
	});
}
