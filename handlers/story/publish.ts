import type { FastifyReply, FastifyRequest } from 'fastify';
import { useUser } from '../../hooks.js';
import { storiesModel } from '../../models/index.js';
import { throwError } from '../../utils/error.js';

interface ParamsStoryId {
	Params: {
		storyId: string;
	};
}

export async function publishHandler(
	request: FastifyRequest<ParamsStoryId>,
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
