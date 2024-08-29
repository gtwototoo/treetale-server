import type { FastifyReply } from 'fastify';
import { storiesModel } from '../../models/index.js';
import { throwError } from '../../utils/error.js';
import type { IStoryFile } from './types.js';

export async function validateSA(
	upload: boolean,
	{ storyId, frameId, folder, type }: IStoryFile,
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
				message: {
					imageUrl: story.imageUrl,
				},
			});

			return;
		}
	}

	if (isFrameFolder && frameId) {
		const frame = story.frames.find((story) => story.frameId === +frameId);

		if (!frame) return throwError(reply, 404, 'Блок не найден');

		if (
			upload &&
			((frame.imageUrl && type === 'image') ||
				(frame.soundUrl && type === 'sound'))
		) {
			if (type === 'image') {
				reply.send({
					error: false,
					message: {
						imageUrl: frame.imageUrl,
					},
				});
			} else {
				reply.send({
					error: false,
					message: {
						soundUrl: frame.soundUrl,
					},
				});
			}

			return;
		}
	}

	return story;
}
