import type { FastifyReply, FastifyRequest } from 'fastify';

import type { ObjectSchema } from 'joi';
import {
	DEFAULT_COLOR,
	STORIES_MAX_DRAFTS,
	STORY_WITHOUT_WORKSPACE,
} from '../constants.js';
import { useStory, useUser } from '../hooks.js';
import {
	deleteImagesModel,
	storiesModel,
	type IStoryFrame,
	type IStoryOffset,
	type IStoryVars,
} from '../models/index.js';
import {
	EditAreaSchema,
	EditInformationSchema,
	EditVarsSchema,
} from '../schemas/story.js';
import { contrastText, type TRGB } from '../utils/contrast.js';
import { throwError } from '../utils/error.js';
import { loadUsers } from '../utils/load-users.js';

async function createHandler(request: FastifyRequest, reply: FastifyReply) {
	const user = await useUser(request);

	if (!user) {
		return throwError(reply, 401);
	}

	const { userId } = user;

	const storiesLength = await storiesModel.countDocuments({
		userId,
		draft: true,
	});

	if (storiesLength >= STORIES_MAX_DRAFTS) {
		return throwError(reply, 403, 'Превышено количество черновиков');
	}

	const storyId = (await storiesModel.countDocuments()) + 1;

	await storiesModel.create({
		storyId,
		userId,
		frames: [
			{
				frameId: 1,
			},
		],
	});

	reply.code(201).send({
		error: false,
		storyId,
	});
}

const allowedSections = ['information', 'vars', 'area'] as const;

type IEditSections = (typeof allowedSections)[number];

interface IEditInformation {
	title: string | null;
	description: string | null;
	tags: Array<string>;
	color: TRGB;
	draft: boolean;
}

interface IEditVars {
	vars: Array<IStoryVars>;
}

interface IEditArea {
	frames: Array<IStoryFrame>;
	offset: IStoryOffset;
	zoom: number;
}

async function editHandler(
	request: FastifyRequest<{
		Params: {
			id: string;
		};
		Querystring: {
			sections: IEditSections;
		};
		Body: IEditInformation & IEditVars & IEditArea;
	}>,
	reply: FastifyReply,
) {
	const { sections } = request.query;

	const schemas: Record<IEditSections, ObjectSchema> = {
		information: EditInformationSchema,
		vars: EditVarsSchema,
		area: EditAreaSchema,
	};

	const schema = schemas[sections];

	if (!schema) {
		throw new Error('Schema not implemented');
	}

	const { error } = schema.validate(request.body);

	if (error) {
		return throwError(reply, 400, error.message);
	}

	const story = await useStory(request);

	if (!story) {
		return throwError(reply, 404, 'История не найдена');
	}

	if (sections === 'information') {
		const { title, description, tags, color, draft } = request.body;

		story.title = title;
		story.description = description;
		story.tags = tags;
		story.color = color.length
			? color
			: story.color.length
			  ? story.color
			  : DEFAULT_COLOR;
		story.draft = draft;
		story.darkTheme = Boolean(contrastText(story.color));
	} else if (sections === 'vars') {
		const { vars } = request.body;

		story.vars = vars;
	} else if (sections === 'area') {
		const { frames, offset, zoom } = request.body;

		for (const frame of story.frames) {
			if (frame.imageUrl) {
				const newFrame = frames.find(
					({ frameId }) => frameId === frame.frameId,
				);

				if (!newFrame) {
					await deleteImagesModel.create({
						imageUrl: frame.imageUrl,
					});
				} else {
					newFrame.imageUrl = frame.imageUrl;
				}
			}
		}

		story.frames = frames;
		story.offset = offset;
		story.zoom = zoom;
	}

	await story.save();

	reply.send({
		error: false,
	});
}

async function deleteHandler(
	request: FastifyRequest<{
		Params: {
			id: string;
		};
	}>,
	reply: FastifyReply,
) {
	const user = await useUser(request);

	if (!user) {
		return throwError(reply, 401);
	}

	const story = await useStory(request);

	if (story) {
		const promises = [];

		if (story.imageUrl) {
			promises.push(
				deleteImagesModel.create({
					imageUrl: story.imageUrl,
				}),
			);
		}

		for (const frame of story.frames) {
			if (frame.imageUrl) {
				promises.push(
					deleteImagesModel.create({
						imageUrl: frame.imageUrl,
					}),
				);
			}
		}

		promises.push(story.deleteOne());

		await Promise.all(promises);
	}

	reply.send({
		error: false,
	});
}

async function likeHandler(
	request: FastifyRequest<{
		Params: {
			id: string;
		};
	}>,
	reply: FastifyReply,
) {
	const user = await useUser(request);

	if (!user) {
		return throwError(reply, 401);
	}

	const story = await useStory(request);

	if (!story) {
		return throwError(reply, 404, 'История не найдена');
	}

	const { userId } = user;

	const liked = story.likes.some((id) => id === userId);

	if (liked) {
		story.likes = story.likes.filter((id) => id !== userId);
	} else {
		story.likes.push(userId);
	}

	await story.save();

	reply.send({
		error: false,
		liked: !liked,
	});
}

async function searchHandler(
	request: FastifyRequest<{
		Querystring: {
			row: string;
		};
	}>,
	reply: FastifyReply,
) {
	const { row } = request.query;

	const stories = await storiesModel
		.find({
			title: { $regex: row, $options: 'i' },
			draft: false,
		})
		.select(STORY_WITHOUT_WORKSPACE)
		.lean();

	if (!stories) {
		return throwError(reply, 404, 'Запрашиваемые истории не найдены');
	}

	reply.send({
		error: false,
		stories,
		authors: await loadUsers(stories),
	});
}

export const story = {
	createHandler,
	editHandler,
	deleteHandler,
	likeHandler,
	searchHandler,
};
