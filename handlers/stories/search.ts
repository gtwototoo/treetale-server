import type { FastifyReply, FastifyRequest } from 'fastify';
import { STORY_PUBLIC } from '../../constants.js';
import {
	storiesModel,
	type TGenre,
	type TStoryStatus,
} from '../../models/index.js';
import { throwError } from '../../utils/error.js';
import { loadUsers } from '../../utils/loadUsers.js';

interface SearchQuery {
	Querystring: {
		row: string;
		format?: string;
		genres: string;
	};
}

interface StoriesFilter {
	title?: { $regex: string; $options: string };
	status: TStoryStatus;
	format?: string;
	genre?: { $in: TGenre[] };
}

export async function searchHandler(
	request: FastifyRequest<SearchQuery>,
	reply: FastifyReply,
): Promise<void> {
	const { row, genres, format } = request.query;

	const filter: StoriesFilter = {
		status: 'published',
	};

	if (row) {
		filter.title = { $regex: row, $options: 'i' };
	}

	if (genres) {
		filter.genre = { $in: genres.split(',') as TGenre[] };
	}

	if (format) {
		filter.format = format;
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
