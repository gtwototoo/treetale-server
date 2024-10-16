import type { FastifyReply, FastifyRequest } from 'fastify';
import omit from 'lodash/omit.js';
import { useUser } from '../../hooks.js';
import { storiesModel } from '../../models/index.js';
import { progressModel } from '../../models/progresses.js';
import { throwError } from '../../utils/error.js';

interface ParamsStoryId {
	Params: {
		storyId: string;
	};
}

// function updatedVersion(
// 	oldVersion: string,
// 	newFrames: IStoryFrame[],
// 	oldFrames: IStoryFrame[],
// ) {
// 	const { added, updated, deleted } = detailedDiff(newFrames, oldFrames);

// 	const splitVersion = oldVersion.split('.');

// 	if (Object.keys(added).length || Object.keys(deleted).length) {
// 		return `${+splitVersion[0] + 1}.0`;
// 	}

// 	if (Object.keys(updated).length) {
// 		const updatedOnlyEditingParams = (frame: IStoryFrame) => {
// 			return Object.keys(frame).every((key) =>
// 				['x', 'y', 'title'].includes(key),
// 			);
// 		};

// 		if (!Object.values(updated).every(updatedOnlyEditingParams)) {
// 			return `${splitVersion[0]}.${+splitVersion[1] + 1}`;
// 		}
// 	}

// 	return oldVersion;
// }

function updatedVersion(oldVersion: string) {
	return `${+oldVersion.split('.')[0] + 1}.0`;
}

export async function publishHandler(
	request: FastifyRequest<ParamsStoryId>,
	reply: FastifyReply,
): Promise<void> {
	const { storyId } = request.params;
	const user = await useUser(request);
	const adminUser = user?.role === 'admin' || user?.role === 'moderator';

	if (!adminUser) {
		return throwError(reply, 401, 'У вас недостаточно прав');
	}

	const stories = await storiesModel.find({ storyId });
	const reviewingStory = stories.find(({ status }) => status === 'review'); // 5.0 > 6.0 (есть изменения)

	if (!reviewingStory) {
		return throwError(reply, 404, 'Публикуемая история не найдена');
	}

	const newVersion = updatedVersion(reviewingStory.version);
	const currentStory = stories.find(({ status }) => status === 'current');

	if (currentStory) {
		const hasReaders = await progressModel.count({
			storyId,
			version: currentStory.version,
		});

		if (hasReaders) {
			const storyInfo = omit(currentStory.toObject(), '_id');

			await storiesModel.create({
				...storyInfo,
				status: 'archived',
			});

			// под вопросом
			await progressModel.updateMany(
				{
					storyId,
				},
				{
					isArchived: true,
				},
			);
		}

		await storiesModel.deleteOne({ _id: currentStory._id });
	}

	const storyInfo = omit(reviewingStory.toObject(), '_id');

	await storiesModel.create({
		...storyInfo,
		version: newVersion,
		status: 'current',
	});

	reviewingStory.version = newVersion;
	reviewingStory.status = 'published';

	await reviewingStory.save();

	reply.send({
		error: false,
		message: {
			version: newVersion,
		},
	});
}
