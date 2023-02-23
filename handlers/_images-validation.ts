import type { FastifyReply } from 'fastify';

import { IDocumentStories, storiesModel } from '../models/index.js';
import type { IActions, IQueryStory } from './images.js';

export async function validateSA(
	upload: boolean,
	actions: IActions,
	{ storyId, frameId }: IQueryStory,
	reply: FastifyReply
) {
	const isFrame = actions === 'storyFrameImageId';

	if (actions === 'storyImageId' || isFrame) {
		if (!storyId || (isFrame && !frameId)) {
			reply.code(400).send({
				error: true,
			});

			return;
		}
	}

	let story: IDocumentStories | undefined = undefined;

	if (storyId) {
		story = await storiesModel.findOne({
			storyId: +storyId,
		});

		if (!story) {
			reply.code(404).send({
				error: true,
				message: 'История не найдена',
			});

			return;
		}

		if (upload && story.imageId) {
			reply.send({
				error: false,
				imageId: story.imageId,
			});

			return;
		}

		if (isFrame && frameId) {
			const frame = story.frames.find((story) => story.frameId === +frameId);

			if (!frame) {
				reply.code(404).send({
					error: true,
					message: 'Фрейм не найден',
				});

				return;
			}

			if (upload && frame.imageId) {
				reply.send({
					error: false,
					imageId: frame.imageId,
				});

				return;
			}
		}
	}

	return story;
}
