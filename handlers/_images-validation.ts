import type { IQueryStory, TFolderName } from './s3.js';

import type { FastifyReply } from 'fastify';
import { storiesModel } from '../models/index.js';
import { throwError } from '../utils/error.js';

export async function validateSA(
	upload: boolean,
	folder: TFolderName,
	{ storyId, frameId }: IQueryStory,
	reply: FastifyReply,
) {
	const isFrameFolder = folder === 'frames';
	const isStoryFolder = folder === 'stories';

	if (!storyId || (isFrameFolder && !frameId)) {
		return throwError(reply, 400);
	}

	const story = await storiesModel.findOne({
		storyId: +storyId,
	});

	if (!story) return throwError(reply, 404, 'История не найдена');

	if (isStoryFolder) {
		if (upload && story.imageUrl) {
			reply.send({
				error: false,
				imageUrl: story.imageUrl,
			});

			return;
		}
	}

	if (isFrameFolder && frameId) {
		const frame = story.frames.find((story) => story.frameId === +frameId);

		if (!frame) return throwError(reply, 404, 'Фрейм не найден');

		if (upload && frame.imageUrl) {
			reply.send({
				error: false,
				imageUrl: frame.imageUrl,
			});

			return;
		}
	}

	return story;
}
