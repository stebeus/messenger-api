import { Hono } from 'hono';
import { describeRoute, resolver } from 'hono-openapi';

import { BadRequestErrorResponse, UnauthorizedErrorResponse } from '#contracts/dtos.ts';
import { FriendRequestNotFoundErrorResponse } from '#features/friend-requests/contracts/dtos.ts';
import { friendRequestService } from '#features/friend-requests/services.ts';
import { UserQuery } from '#features/users/contracts/dtos.ts';
import { posthog } from '#lib/index.ts';
import { requireAuth, validate } from '#middleware/index.ts';

import {
	CreateFriendParams,
	FriendParams,
	Friendship,
	FriendshipNotFoundErrorResponse,
	ListFriendsResponse,
} from './contracts/index.ts';
import { friendshipService } from './services.ts';

export const friends = new Hono();

friends.get(
	'/',
	describeRoute({
		description: 'Retrieves friends matching the specified query.',
		tags: ['Friends'],
		responses: {
			200: {
				description: 'Friends matching the specified query.',
				content: { 'application/json': { schema: resolver(ListFriendsResponse) } },
			},
			400: {
				description: 'Invalid query parameters.',
				content: { 'application/json': { schema: resolver(BadRequestErrorResponse) } },
			},
			401: {
				description: 'Authentication is required.',
				content: { 'application/json': { schema: resolver(UnauthorizedErrorResponse) } },
			},
		},
	}),
	validate('query', UserQuery),
	requireAuth,
	async (c) => {
		const { user } = c.var.auth;
		const query = c.req.valid('query');

		const data = await friendshipService.find({ userId: user.id, query });

		return c.json({ data });
	},
);

friends.post(
	'/:requesterId',
	describeRoute({
		description: 'Accepts a friend request and creates a DM for the friends.',
		tags: ['Friends'],
		responses: {
			201: {
				description: 'The new friendship.',
				content: { 'application/json': { schema: resolver(Friendship) } },
			},
			400: {
				description: 'Invalid ID parameter.',
				content: { 'application/json': { schema: resolver(BadRequestErrorResponse) } },
			},
			401: {
				description: 'Authentication is required.',
				content: { 'application/json': { schema: resolver(UnauthorizedErrorResponse) } },
			},
			404: {
				description: 'Friend request not found.',
				content: { 'application/json': { schema: resolver(FriendRequestNotFoundErrorResponse) } },
			},
		},
	}),
	validate('param', CreateFriendParams),
	requireAuth,
	async (c) => {
		const { user } = c.var.auth;
		const { requesterId } = c.req.valid('param');

		const data = await friendRequestService.accept({ recipientId: user.id, requesterId });

		posthog?.capture({
			event: 'friend_request_accepted',
			properties: { direct_message_created: true },
		});

		return c.json({ data }, 201);
	},
);

friends.delete(
	'/:friendId',
	describeRoute({
		description: 'Unfriends a user.',
		tags: ['Friends'],
		responses: {
			200: {
				description: 'The unfriended user.',
				content: { 'application/json': { schema: resolver(Friendship) } },
			},
			400: {
				description: 'Invalid ID parameter.',
				content: { 'application/json': { schema: resolver(BadRequestErrorResponse) } },
			},
			401: {
				description: 'Authentication is required.',
				content: { 'application/json': { schema: resolver(UnauthorizedErrorResponse) } },
			},
			404: {
				description: 'Friend not found.',
				content: { 'application/json': { schema: resolver(FriendshipNotFoundErrorResponse) } },
			},
		},
	}),
	validate('param', FriendParams),
	requireAuth,
	async (c) => {
		const { user } = c.var.auth;
		const { friendId } = c.req.valid('param');

		const data = await friendshipService.unfriend({ user1Id: user.id, user2Id: friendId });

		posthog?.capture({
			event: 'friendship_ended',
			properties: {
				friendship_duration_days: Math.floor((Date.now() - data.createdAt.getTime()) / 86_400_000),
			},
		});

		return c.json({ data });
	},
);
