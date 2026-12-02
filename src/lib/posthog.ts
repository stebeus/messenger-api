import { PostHog } from 'posthog-node';

import { config } from '#config.ts';

export const posthog = new PostHog(config.posthog.projectToken, {
	enableExceptionAutocapture: true,
	host: config.posthog.host,
	logs: {
		serviceName: 'messenger-api',
	},
});

export const posthogLogger = posthog.logger;
