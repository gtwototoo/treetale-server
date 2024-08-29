import type { FastifyReply, FastifyRequest } from 'fastify';
import { useUser } from '../../hooks.js';
import {
	deleteFilesModel,
	type IDeleteFiles,
	storiesModel,
} from '../../models/index.js';
import { throwError } from '../../utils/error.js';

interface ParamsStoryId {
	Params: {
		storyId: string;
	};
}

export async function deleteHandler(
	request: FastifyRequest<ParamsStoryId>,
	reply: FastifyReply,
): Promise<void> {
	const user = await useUser(request);
	const { storyId } = request.params;

	if (!user) {
		return throwError(reply, 401);
	}

	const story = await storiesModel.findOne({
		storyId,
		userId: user.userId,
	});

	if (story) {
		const promises: Promise<IDeleteFiles>[] = [];

		if (story.imageUrl) {
			promises.push(
				deleteFilesModel.create({
					fileUrl: story.imageUrl,
				}),
			);
		}

		for (const frame of story.frames) {
			if (frame.imageUrl) {
				promises.push(
					deleteFilesModel.create({
						fileUrl: frame.imageUrl,
					}),
				);
			}
		}

		await Promise.all(promises);
		await story.deleteOne();
	}

	reply.send({
		error: false,
	});
}
