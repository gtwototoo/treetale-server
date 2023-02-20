import type { FastifyReply, FastifyRequest } from 'fastify';
import Joi from 'joi';

import { STORIES_MAX_DRAFTS } from '../constants.js';
import { useStory, useUser } from '../hooks.js';
import {
	allowedVarsExpect,
	deleteImagesModel,
	storiesModel,
	type IStoryFrame,
	type IStoryGrabbingOffsets,
	type IStoryVars,
} from '../models/index.js';

async function createHandler(request: FastifyRequest, reply: FastifyReply) {
	const user = await useUser(request);

	if (!user) {
		reply.code(401).send({
			success: false,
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
			success: false,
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
		success: true,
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
	grabbingOffsets: IStoryGrabbingOffsets;
	grabbingScale: number;
}

// TODO: improve validation
const EditInformationSchema = Joi.object({
	title: Joi.string().allow(null).required(),
	description: Joi.string().allow(null).required(),
	tags: Joi.array().items(Joi.string()).required(),
	color: Joi.array().items(Joi.number()).required(),
	draft: Joi.boolean().required(),
}).required();

// TODO: improve validation
const EditVarsSchema = Joi.object({
	vars: Joi.array()
		.items(
			Joi.object({
				name: Joi.string().allow(null).required(),
				expect: Joi.valid(...allowedVarsExpect).required(),
				value: Joi.string().allow(null).required(),
			})
		)
		.required(),
}).required();

// TODO: improve validation
const EditAreaSchema = Joi.object({
	frames: Joi.array()
		.items(
			Joi.object({
				frameId: Joi.number().required(),
				title: Joi.string().allow(null).required(),
				text: Joi.string().allow(null).required(),
				x: Joi.number().required(),
				y: Joi.number().required(),
				rotated: Joi.boolean().required(),
				hidden: Joi.boolean().required(),
				choices: Joi.array()
					.items({
						choiceId: Joi.number().allow(null).required(),
						frameId: Joi.number().allow(null).required(),
						text: Joi.string().allow(null).required(),
					})
					.required(),
			})
		)
		.required(),
	grabbingOffsets: Joi.object({
		x: Joi.number().required(),
		y: Joi.number().required(),
	}).required(),
	grabbingScale: Joi.number().required(),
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
	reply: FastifyReply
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
			success: false,
			message: error.message,
		});

		return;
	}

	const story = await useStory(request);

	if (!story) {
		reply.code(404).send({
			success: false,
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
		const { frames, grabbingOffsets, grabbingScale } = request.body;

		for (const frame of story.frames) {
			if (frame.imageId) {
				const newFrame = frames.find(
					({ frameId }) => frameId === frame.frameId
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
		story.grabbingOffsets = grabbingOffsets;
		story.grabbingScale = grabbingScale;
	}

	await story.save();

	reply.send({
		success: true,
	});
}

async function deleteHandler(
	request: FastifyRequest<{
		Params: {
			id: string;
		};
	}>,
	reply: FastifyReply
) {
	const user = await useUser(request);

	if (!user) {
		reply.code(401).send({
			success: false,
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
				})
			);
		}

		for (const frame of story.frames) {
			if (frame.imageId) {
				promises.push(
					deleteImagesModel.create({
						imageId: frame.imageId,
					})
				);
			}
		}

		promises.push(story.delete());

		await Promise.all(promises);
	}

	reply.send({
		success: true,
	});
}

async function likeHandler(
	request: FastifyRequest<{
		Params: {
			id: string;
		};
	}>,
	reply: FastifyReply
) {
	const user = await useUser(request);

	if (!user) {
		reply.code(401).send({
			success: false,
		});

		return;
	}

	const story = await useStory(request);

	if (!story) {
		reply.code(404).send({
			success: false,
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
		success: true,
		liked: !liked,
	});
}

export const story = {
	createHandler,
	editHandler,
	deleteHandler,
	likeHandler,
};
