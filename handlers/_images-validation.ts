import type { FastifyReply } from 'fastify';

import { IDocumentStories, storiesModel } from '../models/index.js';
import type { IActions, IQueryStory } from './images.js';

export async function validateStoryActions(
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

		if (story.imageId) {
			reply.code(409).send({
				success: false,
				message: 'Загрузка фотографии невозможна',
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

			if (frame.imageId) {
				reply.code(409).send({
					success: false,
					message: 'Загрузка фотографии невозможна',
				});

				return;
			}
		}
	}

	return story;
}
