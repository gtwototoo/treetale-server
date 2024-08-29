import type { FastifyReply, FastifyRequest } from 'fastify';
import { useUser } from '../../hooks.js';
import { storiesModel } from '../../models/index.js';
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

	if (!user || user.role === 'member') {
		return throwError(reply, 401, 'У вас недостаточно прав');
	}

	const story = await storiesModel.findOne({ storyId, status: 'review' });

	if (!story) {
		return throwError(reply, 404, 'История не найдена');
	}

	story.status = 'published';
	story.version = updatedVersion(story.version);

	await story.save();

	reply.send({
		error: false,
		message: {
			version: story.version,
		},
	});
}
