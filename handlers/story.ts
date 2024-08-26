import type { FastifyReply, FastifyRequest } from 'fastify';

import createDOMPurify from 'dompurify';
import { JSDOM } from 'jsdom';

import { detailedDiff } from 'deep-object-diff';
import type { ValidationError } from 'yup';
import {
	DEFAULT_COLOR,
	STORIES_MAX_DRAFTS,
	STORY_PUBLIC,
} from '../constants.js';
import { useUser } from '../hooks.js';
import {
	deleteFilesModel,
	storiesModel,
	type INote,
	type IStoryFrame,
	type IStoryOffset,
	type IStoryVars,
	type TGenre,
	type TStoryStatus,
} from '../models/index.js';
import { notesSchema } from '../schemas/notes.js';
import {
	editAreaSchema,
	editInformationPublishSchema,
	editInformationSchema,
} from '../schemas/story.js';
import { variablesSchema } from '../schemas/variables.js';
import { contrastText, type TRGB } from '../utils/contrast.js';
import { throwError } from '../utils/error.js';
import { loadUsers } from '../utils/load-users.js';

type IEditSection = 'info' | 'vars' | 'area' | 'notes';

interface IEditInformation {
	title: string | null;
	description: string | null;
	tags: Array<string>;
	color: TRGB;
	status: TStoryStatus;
	genre: TGenre;
}

interface IEditVars {
	vars: Array<IStoryVars>;
}

interface IEditNotes {
	notes: Array<INote>;
}

interface IEditArea {
	frames: Array<IStoryFrame>;
	offset: IStoryOffset;
	zoom: number;
}

interface IEdit extends IParamsStoryId {
	Querystring: {
		section: IEditSection;
	};
	Body: IEditInformation & IEditVars & IEditArea & IEditNotes;
}

interface IParamsStoryId {
	Params: {
		storyId: string;
	};
}

const window = new JSDOM('').window;
const DOMPurify = createDOMPurify(window);

async function createHandler(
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
					sort: { created: -1 },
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

interface ISectionSchemas {
	info: typeof editInformationSchema;
	vars: typeof variablesSchema;
	area: typeof editAreaSchema;
	notes: typeof notesSchema;
}

async function editHandler(
	request: FastifyRequest<IEdit>,
	reply: FastifyReply,
): Promise<void> {
	const { section } = request.query;
	const { storyId } = request.params;

	const schemas: ISectionSchemas = {
		info: editInformationSchema,
		vars: variablesSchema,
		area: editAreaSchema,
		notes: notesSchema,
	};

	const schema = schemas[section];

	if (!schema) {
		return throwError(reply, 400, 'Схема не найдена');
	}

	try {
		await schema.validate(request.body);
	} catch (error) {
		return throwError(reply, 400, (error as ValidationError).errors[0]);
	}

	const user = await useUser(request);

	if (!user) {
		return throwError(reply, 401);
	}

	const story = await storiesModel.findOne({
		storyId: +storyId,
		userId: user.userId,
	});

	if (!story) {
		return throwError(reply, 404, 'История не найдена');
	}

	if (section === 'info') {
		const { title, description, tags, color, genre } = request.body;

		const cleanDescription = description
			? DOMPurify.sanitize(description)
			: description;

		story.title = title;
		story.description = cleanDescription;
		story.tags = tags;
		story.color = color.length
			? color
			: story.color.length
				? story.color
				: DEFAULT_COLOR;
		story.genre = genre;
		story.darkTheme = Boolean(contrastText(story.color));
	} else if (section === 'notes') {
		const { notes } = request.body;

		story.notes = notes;
	} else if (section === 'vars') {
		const { vars } = request.body;

		story.vars = vars;
	} else if (section === 'area') {
		const { frames, offset, zoom } = request.body;
		const storyObject = story.toObject();
		const { added, updated, deleted } = detailedDiff(
			storyObject.frames,
			frames,
		);

		for (const frame of frames) {
			const text = frame.text;
			const cleanText = text ? DOMPurify.sanitize(text) : text;

			frame.text = cleanText;

			for (const choice of frame.choices) {
				const text = choice.text;
				const cleanText = text ? DOMPurify.sanitize(text) : text;

				choice.text = cleanText;
			}
		}

		for (const frame of story.frames) {
			if (frame.imageUrl) {
				const newFrame = frames.find(
					({ frameId }) => frameId === frame.frameId,
				);

				if (!newFrame) {
					await deleteFilesModel.create({
						fileUrl: frame.imageUrl,
					});
				} else {
					newFrame.imageUrl = frame.imageUrl;
				}
			}
		}

		const splitVersion = story.version ? story.version.split('.') : '1.0';

		if (Object.keys(added).length || Object.keys(deleted).length) {
			story.version = `${+splitVersion[0] + 1}.0`;
		} else if (Object.keys(updated).length) {
			const updatedOnlyEditingParams = (frame: IStoryFrame) => {
				return Object.keys(frame).every((key) =>
					['x', 'y', 'title'].includes(key),
				);
			};

			if (!Object.values(updated).every(updatedOnlyEditingParams)) {
				story.version = `${splitVersion[0]}.${+splitVersion[1] + 1}`;
			}
		}

		story.frames = frames;
		story.offset = offset;
		story.zoom = zoom;
		story.updated = Date.now();
	}

	await story.save();

	reply.send({
		error: false,
	});
}

async function deleteHandler(
	request: FastifyRequest<IParamsStoryId>,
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
		const promises = [];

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

		promises.push(story.deleteOne());

		await Promise.all(promises);
	}

	reply.send({
		error: false,
	});
}

async function likeHandler(
	request: FastifyRequest<IParamsStoryId>,
	reply: FastifyReply,
): Promise<void> {
	const { storyId } = request.params;
	const user = await useUser(request);

	if (!user) {
		return throwError(reply, 401);
	}

	const story = await storiesModel.findOne({
		storyId,
	});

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
		message: {
			liked: !liked,
		},
	});
}

async function publishHandler(
	request: FastifyRequest<IParamsStoryId>,
	reply: FastifyReply,
): Promise<void> {
	const { storyId } = request.params;
	const user = await useUser(request);

	if (!user || user.role === 'member') {
		return throwError(reply, 401);
	}

	await storiesModel.updateOne(
		{
			storyId,
			status: 'review',
		},
		{
			status: 'published',
		},
	);

	reply.send({
		error: false,
	});
}

async function reviewRequestHandler(
	request: FastifyRequest<IParamsStoryId>,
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
	});

	if (!story) {
		return throwError(reply, 404, 'История не найдена');
	}

	const { title, description, genre, imageUrl, tags, color } =
		story.toObject();

	try {
		await editInformationPublishSchema.validate({
			title,
			description,
			genre,
			imageUrl,
			tags,
			color,
		});
	} catch (error) {
		return throwError(reply, 400, (error as ValidationError).errors[0]);
	}

	story.status = story.status === 'draft' ? 'review' : 'draft';

	await story.save();

	reply.send({
		error: false,
	});
}

async function getHandler(
	request: FastifyRequest<IParamsStoryId>,
	reply: FastifyReply,
): Promise<void> {
	interface IFilter {
		storyId: string;
		userId?: number;
	}

	const { storyId } = request.params;
	const user = await useUser(request);

	if (!user) {
		return throwError(reply, 401);
	}

	const filter: IFilter = {
		storyId,
	};

	if (user.role !== 'admin' && user.role !== 'moderator') {
		filter.userId = user.userId;
	}

	const story = await storiesModel.findOne(filter).lean();

	if (!story) {
		return throwError(reply, 404, 'История не найдена');
	}

	reply.send({
		error: false,
		message: {
			story,
		},
	});
}

async function searchHandler(
	request: FastifyRequest<{
		Querystring: {
			row: string;
			genres: string;
		};
	}>,
	reply: FastifyReply,
): Promise<void> {
	interface IFilter {
		title?: { $regex: string; $options: string };
		status: TStoryStatus;
		genre?: { $in: Array<TGenre> };
	}

	const { row, genres } = request.query;

	const filter: IFilter = {
		status: 'published',
	};

	if (row) {
		filter.title = { $regex: row, $options: 'i' };
	}

	if (genres) {
		filter.genre = { $in: genres.split(',') as Array<TGenre> };
	}

	const stories = await storiesModel.find(filter).select(STORY_PUBLIC).lean();

	if (!stories) {
		return throwError(reply, 404, 'Запрашиваемые истории не найдены');
	}

	reply.send({
		error: false,
		message: {
			stories,
			authors: await loadUsers(stories),
		},
	});
}

export const story = {
	createHandler,
	editHandler,
	deleteHandler,
	likeHandler,
	searchHandler,
	reviewRequestHandler,
	publishHandler,
	getHandler,
};
