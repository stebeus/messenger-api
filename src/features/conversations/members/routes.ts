import { Hono } from 'hono';
import { describeRoute, resolver } from 'hono-openapi';

import {
	BadRequestErrorResponse,
	ForbiddenErrorResponse,
	UnauthorizedErrorResponse,
} from '#contracts/dtos.ts';
import { BanForbiddenErrorResponse } from '#features/conversations/groups/bans/contracts/dtos.ts';
import { GroupMemberParams, GroupParams } from '#features/conversations/groups/contracts/dtos.ts';
import { UserQuery } from '#features/users/contracts/dtos.ts';
import { posthog } from '#lib/index.ts';
import { requireAuth, validate } from '#middleware/index.ts';

import {
	ListMembersResponse,
	Member,
	MemberConflictErrorResponse,
	MemberNotFoundErrorResponse,
	UpdateMemberBodyRequest,
} from './contracts/index.ts';
import { memberService } from './services.ts';

export const members = new Hono();

members.get(
	'/',
	describeRoute({
		description: 'Retrieves members matching the specified query.',
		tags: ['Members'],
		responses: {
			200: {
				description: 'Members matching the specified query.',
				content: { 'application/json': { schema: resolver(ListMembersResponse) } },
			},
			400: {
				description: 'Invalid group ID or query parameters.',
				content: { 'application/json': { schema: resolver(BadRequestErrorResponse) } },
			},
			401: {
				description: 'Authentication is required.',
				content: { 'application/json': { schema: resolver(UnauthorizedErrorResponse) } },
			},
			403: {
				description: 'Membership is required.',
				content: { 'application/json': { schema: resolver(ForbiddenErrorResponse) } },
			},
		},
	}),
	validate('param', GroupParams),
	validate('query', UserQuery),
	requireAuth,
	async (c) => {
		const { user } = c.var.auth;
		const { groupId } = c.req.valid('param');
		const query = c.req.valid('query');

		const data = await memberService.find({ userId: user.id, groupId, query });

		return c.json({ data });
	},
);

members.post(
	'/',
	describeRoute({
		description: 'Joins the specified group.',
		tags: ['Members'],
		responses: {
			201: {
				description: 'The joined group.',
				content: { 'application/json': { schema: resolver(Member) } },
			},
			400: {
				description: 'Invalid group ID parameter.',
				content: { 'application/json': { schema: resolver(BadRequestErrorResponse) } },
			},
			401: {
				description: 'Authentication is required.',
				content: { 'application/json': { schema: resolver(UnauthorizedErrorResponse) } },
			},
			403: {
				description: 'You have been banned from this group.',
				content: { 'application/json': { schema: resolver(BanForbiddenErrorResponse) } },
			},
			409: {
				description: 'Group already joined.',
				content: { 'application/json': { schema: resolver(MemberConflictErrorResponse) } },
			},
		},
	}),
	validate('param', GroupParams),
	requireAuth,
	async (c) => {
		const { user } = c.var.auth;
		const { groupId } = c.req.valid('param');

		const data = await memberService.joinGroup({ userId: user.id, groupId });

		posthog?.capture({ event: 'group_joined', properties: { role: data.role } });

		return c.json({ data }, 201);
	},
);

members.delete(
	'/me',
	describeRoute({
		description: 'Leaves the specified group.',
		tags: ['Members'],
		responses: {
			200: {
				description: 'The exited group.',
				content: { 'application/json': { schema: resolver(Member) } },
			},
			400: {
				description: 'Invalid group ID parameter.',
				content: { 'application/json': { schema: resolver(BadRequestErrorResponse) } },
			},
			401: {
				description: 'Authentication is required.',
				content: { 'application/json': { schema: resolver(UnauthorizedErrorResponse) } },
			},
			403: {
				description: 'Owners cannot leave their own groups.',
				content: { 'application/json': { schema: resolver(ForbiddenErrorResponse) } },
			},
		},
	}),
	validate('param', GroupParams),
	requireAuth,
	async (c) => {
		const { user } = c.var.auth;
		const { groupId } = c.req.valid('param');

		const data = await memberService.leaveGroup({ userId: user.id, groupId });

		posthog?.capture({ event: 'group_left', properties: { role: data.role } });

		return c.json({ data });
	},
);

members.patch(
	'/:memberId',
	describeRoute({
		description: 'Changes the specified member role.',
		tags: ['Members'],
		responses: {
			200: {
				description: 'The updated member.',
				content: { 'application/json': { schema: resolver(Member) } },
			},
			400: {
				description: 'Invalid ID parameters or role.',
				content: { 'application/json': { schema: resolver(BadRequestErrorResponse) } },
			},
			401: {
				description: 'Authentication is required.',
				content: { 'application/json': { schema: resolver(UnauthorizedErrorResponse) } },
			},
			404: {
				description: 'Member not found.',
				content: { 'application/json': { schema: resolver(MemberNotFoundErrorResponse) } },
			},
			403: {
				description: 'You do not have permission to update this member.',
				content: { 'application/json': { schema: resolver(ForbiddenErrorResponse) } },
			},
		},
	}),
	validate('param', GroupMemberParams),
	validate('json', UpdateMemberBodyRequest),
	requireAuth,
	async (c) => {
		const { user } = c.var.auth;
		const { groupId, memberId } = c.req.valid('param');
		const { role } = c.req.valid('json');

		const data = await memberService.changeRole({
			actorId: user.id,
			targetId: memberId,
			groupId,
			role,
		});

		posthog?.capture({ event: 'group_member_role_changed', properties: { role: data.role } });

		return c.json({ data });
	},
);

members.delete(
	'/:memberId',
	describeRoute({
		description: 'Kicks the specified member.',
		tags: ['Members'],
		responses: {
			200: {
				description: 'The kicked user.',
				content: { 'application/json': { schema: resolver(Member) } },
			},
			400: {
				description: 'Invalid ID parameters.',
				content: { 'application/json': { schema: resolver(BadRequestErrorResponse) } },
			},
			401: {
				description: 'Authentication is required.',
				content: { 'application/json': { schema: resolver(UnauthorizedErrorResponse) } },
			},
			404: {
				description: 'Member not found.',
				content: { 'application/json': { schema: resolver(MemberNotFoundErrorResponse) } },
			},
			403: {
				description: 'You do not have permission to kick this member.',
				content: { 'application/json': { schema: resolver(ForbiddenErrorResponse) } },
			},
		},
	}),
	validate('param', GroupMemberParams),
	requireAuth,
	async (c) => {
		const { user } = c.var.auth;
		const { groupId, memberId } = c.req.valid('param');

		const data = await memberService.kick({ actorId: user.id, targetId: memberId, groupId });

		posthog?.capture({ event: 'group_member_kicked', properties: { role: data.role } });

		return c.json({ data });
	},
);
