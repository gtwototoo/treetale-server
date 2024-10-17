import type { FastifyReply, FastifyRequest } from 'fastify';
import omit from 'lodash/omit.js';
import { ValidationError } from 'yup';
import { useUser } from '../../hooks.js';
import { storiesModel, type IStorySchema } from '../../models/index.js';
import { progressModel } from '../../models/progresses.js';
import { editInformationPublishSchema } from '../../schemas/story.js';
import { throwError } from '../../utils/error.js';

interface ParamsStoryId {
	Params: {
		storyId: string;
	};
}

async function saveArchivedProgress(currentStory?: IStorySchema) {
	if (!currentStory) {
		return;
	}

	const archivedProgresses = await progressModel.updateMany(
		{
			storyId: currentStory.storyId,
			version: currentStory.version,
		},
		{
			isArchived: true,
		},
	);

	if (archivedProgresses.modifiedCount) {
		await storiesModel.create({
			...omit(currentStory, '_id'),
			status: 'archived',
		});
	}
}

export async function unpublishHandler(
	request: FastifyRequest<ParamsStoryId>,
	reply: FastifyReply,
): Promise<void> {
	const { storyId } = request.params;
	const user = await useUser(request);

	if (!user) {
		return throwError(reply, 401);
	}

	const stories = await storiesModel.find({
		storyId,
		userId: user.userId,
		status: {
			$ne: 'draft',
		},
	});

	const publishedOrReviewStory = stories.find(
		({ status }) => status === 'published' || status === 'review',
	);
	const currentStory = stories.find(({ status }) => status === 'current');

	if (!publishedOrReviewStory) {
		return throwError(
			reply,
			404,
			'Опубликованная или публикуемая история не найдена',
		);
	}

	const { title, description, genre, imageUrl, tags, color, format } =
		publishedOrReviewStory.toObject();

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

	await saveArchivedProgress(currentStory?.toObject());

	await storiesModel.deleteOne({ _id: currentStory?._id });

	publishedOrReviewStory.status = 'draft';

	await publishedOrReviewStory.save();

	reply.send({
		error: false,
	});
}
