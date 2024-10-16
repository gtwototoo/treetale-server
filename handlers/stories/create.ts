import type { FastifyReply, FastifyRequest } from 'fastify';
import { STORIES_MAX_DRAFTS } from '../../constants.js';
import { useUser } from '../../hooks.js';
import { storiesModel, type IStoryFrame } from '../../models/index.js';
import { throwError } from '../../utils/error.js';

export async function createHandler(
	request: FastifyRequest,
	reply: FastifyReply,
): Promise<void> {
	const user = await useUser(request);

	if (!user) {
		return throwError(reply, 401);
	}

	const { userId } = user;

	const draftCount = await storiesModel.countDocuments({
		userId,
		status: 'draft',
	});

	if (draftCount >= STORIES_MAX_DRAFTS) {
		return throwError(reply, 403, 'Превышено количество черновиков');
	}

	const newStoryId =
		((
			await storiesModel.findOne(
				{},
				{},
				{
					sort: { storyId: -1 },
				},
			)
		)?.storyId || 0) + 1;

	const firstFrame: IStoryFrame = {
		imageUrl: null,
		soundUrl: null,
		title: 'Начало',
		frameId: 1,
		x: 0,
		y: 0,
		text: '',
		modificators: [],
		hidden: false,
		choices: [],
	};

	await storiesModel.create({
		storyId: newStoryId,
		userId,
		frames: [firstFrame],
	});

	reply.code(201).send({
		error: false,
		message: {
			storyId: newStoryId,
		},
	});
}
