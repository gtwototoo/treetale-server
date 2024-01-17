import type { FastifyReply } from 'fastify';
import { storiesModel } from '../models/index.js';
import type { TAllowedFolders } from '../schemas/images.js';
import { throwError } from '../utils/error.js';
import type { IQueryStory } from './s3.js';

export async function validateSA(
	upload: boolean,
	folder: TAllowedFolders,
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

		if (!frame) return throwError(reply, 404, 'Блок не найден');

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
