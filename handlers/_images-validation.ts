import type { FastifyReply } from 'fastify';

import { IDocumentStories, storiesModel } from '../models/index.js';
import type { IActions, IQueryStory } from './images.js';

export async function validateStoryActions(
	upload: boolean,
	actions: IActions,
	{ storyId, frameId }: IQueryStory,
	reply: FastifyReply
) {
	const isFrame = actions === 'storyFrameImageId';

	if (actions === 'storyImageId' || isFrame) {
		if (!storyId || (isFrame && !frameId)) {
			reply.code(400).send({
				success: false,
				message: 'storyId or frameId not specified',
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
				success: false,
				message: 'История не найдена',
			});

			return;
		}

		if (upload && story.imageId) {
			reply.send({
				success: true,
				id: story.imageId,
			});

			return;
		}

		if (isFrame && frameId) {
			const frame = story.frames.find((story) => story.frameId === +frameId);

			if (!frame) {
				reply.code(404).send({
					success: false,
					message: 'Фрейм не найден',
				});

				return;
			}

			if (upload && frame.imageId) {
				reply.send({
					success: true,
					id: frame.imageId,
				});

				return;
			}
		}
	}

	return story;
}
