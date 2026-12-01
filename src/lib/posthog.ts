import { PostHog } from 'posthog-node';

import { config } from '#config.ts';

const missingConfigMessage = (variable: string) =>
	`${variable} variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once ${variable} is configured`;

const { projectToken, host } = config.posthog;

if (config.env !== 'production') {
	if (!projectToken) console.warn(missingConfigMessage('POSTHOG_PROJECT_TOKEN'));
	if (!host) console.warn(missingConfigMessage('POSTHOG_HOST'));
}

export const posthog =
	projectToken && host
		? new PostHog(projectToken, {
				host,
				enableExceptionAutocapture: true,
				logs: { serviceName: 'messenger-api' },
			})
		: undefined;

export const posthogLogger = posthog?.logger;
