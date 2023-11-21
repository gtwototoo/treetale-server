import type { FastifyReply, FastifyRequest } from 'fastify';
import Joi from 'joi';

import { STORIES_MAX_DRAFTS } from '../constants.js';
import { useStory, useUser } from '../hooks.js';
import {
	allowedVarsExpect,
	deleteImagesModel,
	storiesModel,
	type IStoryFrame,
	type IStoryOffset,
	type IStoryVars,
} from '../models/index.js';

async function createHandler(request: FastifyRequest, reply: FastifyReply) {
	const user = await useUser(request);

	if (!user) {
		reply.code(401).send({
			error: true,
		});

		return;
	}

	const { userId } = user;

	const storiesLength = await storiesModel.countDocuments({
		userId,
		draft: true,
	});

	if (storiesLength >= STORIES_MAX_DRAFTS) {
		reply.code(403).send({
			error: true,
			message: 'Превышено количество черновиков',
		});

		return;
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
	color: Array<number>;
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

const EditInformationSchema = Joi.object({
	title: Joi.when('draft', {
		is: Joi.boolean().valid(false),
		then: Joi.string().min(4).max(50).required(),
		otherwise: Joi.string().allow(null).min(4).max(50),
	}),
	description: Joi.when('draft', {
		is: Joi.boolean().valid(false),
		then: Joi.string().max(500).required(),
		otherwise: Joi.string().allow(null).max(500),
	}),
	tags: Joi.array().items(Joi.string().max(32)).max(12).required(),
	color: Joi.array().items(Joi.number().integer()).max(3).required(),
	draft: Joi.boolean().required(),
}).required();

const EditVarsSchema = Joi.object({
	vars: Joi.array()
		.items(
			Joi.object({
				name: Joi.string().allow(null).max(12),
				expect: Joi.string()
					.valid(...allowedVarsExpect)
					.required(),
				value: Joi.string().allow(null).max(32),
			}),
		)
		.required(),
}).required();

const ChoiceSchema = Joi.object({
	choiceId: Joi.number().integer().required(),
	mathOperations: Joi.array().items(
		Joi.object({
			variable: Joi.string(),
			value: Joi.string(),
			symbol: Joi.string(),
			_id: Joi.string(),
		}),
	),
	logicOperations: Joi.array().items(
		Joi.object({
			variable: Joi.string(),
			value: Joi.string(),
			symbol: Joi.string(),
			_id: Joi.string(),
		}),
	),
	frameId: Joi.number().integer().allow(null),
	text: Joi.string().allow(null).max(100),
});

const FrameSchema = Joi.object({
	frameId: Joi.number().integer().required(),
	imageId: Joi.number().integer().allow(null),
	title: Joi.string().max(100).allow(null),
	text: Joi.string().max(1500).allow(null),
	x: Joi.number().required(),
	y: Joi.number().required(),
	hidden: Joi.boolean().required(),
	choices: Joi.array().items(ChoiceSchema).max(10).required(),
});

const EditAreaSchema = Joi.object({
	frames: Joi.array().items(FrameSchema).required(),
	offset: Joi.object({
		x: Joi.number().required(),
		y: Joi.number().required(),
	}).required(),
	zoom: Joi.number().required(),
}).required();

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

	const schema =
		sections === 'information'
			? EditInformationSchema
			: sections === 'vars'
			? EditVarsSchema
			: sections === 'area'
			? EditAreaSchema
			: null;

	if (!schema) {
		throw new Error('schema not implemented');
	}

	const { error } = schema.validate(request.body);

	if (error) {
		reply.code(400).send({
			error: true,
			message: error.message,
		});

		return;
	}

	const story = await useStory(request);

	if (!story) {
		reply.code(404).send({
			error: true,
			message: 'История не найдена',
		});

		return;
	}

	if (sections === 'information') {
		const { title, description, tags, color, draft } = request.body;

		story.title = title;
		story.description = description;
		story.tags = tags;
		story.color = color;
		story.draft = draft;
	} else if (sections === 'vars') {
		const { vars } = request.body;

		story.vars = vars;
	} else if (sections === 'area') {
		const { frames, offset, zoom } = request.body;

		for (const frame of story.frames) {
			if (frame.imageId) {
				const newFrame = frames.find(
					({ frameId }) => frameId === frame.frameId,
				);

				if (!newFrame) {
					await deleteImagesModel.create({
						imageId: frame.imageId,
					});
				} else {
					newFrame.imageId = frame.imageId;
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
		reply.code(401).send({
			error: true,
		});

		return;
	}

	const story = await useStory(request);

	if (story) {
		const promises = [];

		if (story.imageId) {
			promises.push(
				deleteImagesModel.create({
					imageId: story.imageId,
				}),
			);
		}

		for (const frame of story.frames) {
			if (frame.imageId) {
				promises.push(
					deleteImagesModel.create({
						imageId: frame.imageId,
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
		reply.code(401).send({
			error: true,
		});

		return;
	}

	const story = await useStory(request);

	if (!story) {
		reply.code(404).send({
			error: true,
			message: 'История не найдена',
		});

		return;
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

export const story = {
	createHandler,
	editHandler,
	deleteHandler,
	likeHandler,
};
