import type { FastifyReply, FastifyRequest } from 'fastify';
import { ValidationError } from 'yup';
import { useUser } from '../../hooks.js';
import {
	deleteFilesModel,
	type INote,
	type IStoryFrame,
	type IStoryOffset,
	type IStoryVars,
	storiesModel,
	type TGenre,
	type TStoryStatus,
} from '../../models/index.js';
import { contrastText, type TRGB } from '../../utils/contrast.js';
import { throwError } from '../../utils/error.js';

import { detailedDiff } from 'deep-object-diff';
import createDOMPurify from 'dompurify';
import { JSDOM } from 'jsdom';

import { DEFAULT_COLOR } from '../../constants.js';
import { notesSchema } from '../../schemas/notes.js';
import { editAreaSchema, editInformationSchema } from '../../schemas/story.js';
import { variablesSchema } from '../../schemas/variables.js';

type IEditSection = 'info' | 'vars' | 'area' | 'notes';

interface IEditInformation {
	title: string | null;
	description: string | null;
	tags: string[];
	color: TRGB;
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

interface ISectionSchemas {
	info: typeof editInformationSchema;
	vars: typeof variablesSchema;
	area: typeof editAreaSchema;
	notes: typeof notesSchema;
}

const window = new JSDOM('').window;
const DOMPurify = createDOMPurify(window);

export async function updateHandler(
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
