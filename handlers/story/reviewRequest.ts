import type { FastifyReply, FastifyRequest } from 'fastify';
import { ValidationError } from 'yup';
import { useUser } from '../../hooks.js';
import { storiesModel } from '../../models/index.js';
import { editInformationPublishSchema } from '../../schemas/story.js';
import { throwError } from '../../utils/error.js';

interface ParamsStoryId {
	Params: {
		storyId: string;
	};
}

export async function reviewRequestHandler(
	request: FastifyRequest<ParamsStoryId>,
	reply: FastifyReply,
): Promise<void> {
	const { storyId } = request.params;
	const user = await useUser(request);

	if (!user) {
		return throwError(reply, 401);
	}

	const story = await storiesModel.findOne({
		storyId,
		userId: user.userId,
		status: {
			$nin: ['archived', 'current'],
		},
	});

	if (!story) {
		return throwError(reply, 404, 'История не найдена');
	}

	const { title, description, genre, imageUrl, tags, color, format } =
		story.toObject();

	try {
		await editInformationPublishSchema.validate({
			title,
			description,
			genre,
			imageUrl,
			tags,
			color,
			format,
		});
	} catch (error) {
		return throwError(reply, 400, (error as ValidationError).errors[0]);
	}

	if (story.status === 'published') {
		await storiesModel.deleteOne({ storyId, status: 'current' });
	}

	story.status = story.status === 'draft' ? 'review' : 'draft';

	await story.save();

	reply.send({
		error: false,
	});
}
