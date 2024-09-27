import type { FastifyReply, FastifyRequest } from 'fastify';
import { ValidationError } from 'yup';
import { useUser } from '../../hooks.js';
import {
	deleteFilesModel,
	type INote,
	type IStoryComment,
	type IStoryFrame,
	type IStoryOffset,
	type IStoryVars,
	storiesModel,
	type TGenre,
	type TStoryFormat,
	type TStoryStatus,
} from '../../models/index.js';
import { contrastText, type TRGB } from '../../utils/contrast.js';
import { throwError } from '../../utils/error.js';

import createDOMPurify from 'dompurify';
import { JSDOM } from 'jsdom';

import { DEFAULT_COLOR } from '../../constants.js';
import { notesSchema } from '../../schemas/notes.js';
import { editAreaSchema, editInformationSchema } from '../../schemas/story.js';
import { variablesSchema } from '../../schemas/variables.js';

type Section = 'info' | 'vars' | 'area' | 'notes';

interface IEditInformation {
	title: string | null;
	description: string | null;
	tags: string[];
	color: TRGB;
	format: TStoryFormat;
	status: TStoryStatus;
	genre: TGenre;
}

interface IEditVars {
	vars: IStoryVars[];
}

interface IEditNotes {
	notes: INote[];
}

interface IEditArea {
	frames: IStoryFrame[];
	comments: IStoryComment[];
	offset: IStoryOffset;
	zoom: number;
}

interface EditRequest {
	Body: IEditInformation & IEditVars & IEditArea & IEditNotes;
	Params: {
		storyId: string;
		section: Section;
	};
}

interface SectionSchemas {
	info: typeof editInformationSchema;
	vars: typeof variablesSchema;
	area: typeof editAreaSchema;
	notes: typeof notesSchema;
}

const window = new JSDOM('').window;
const DOMPurify = createDOMPurify(window);

function sanitizeText(frames: IStoryFrame[]) {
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
}

export async function updateHandler(
	request: FastifyRequest<EditRequest>,
	reply: FastifyReply,
): Promise<void> {
	const { storyId, section } = request.params;

	const schemas: SectionSchemas = {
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
		status: {
			$nin: ['archived', 'current'],
		},
	});

	if (!story) {
		return throwError(reply, 404, 'История не найдена');
	}

	if (section === 'info') {
		const { title, description, tags, color, genre, format } = request.body;

		const cleanDescription = description
			? DOMPurify.sanitize(description)
			: description;

		story.title = title;
		story.format = format;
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
		const { frames, offset, zoom, comments } = request.body;

		sanitizeText(frames);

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

		story.comments = comments;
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
