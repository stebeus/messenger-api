import { PostHog } from 'posthog-node';

import { config } from '#config.ts';

const warnMissingConfig = (variable: string) =>
	`${variable} variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once ${variable} is configured`;

const { host, projectToken } = config.posthog;

if (config.env !== 'production') {
	if (host != null) console.warn(warnMissingConfig('POSTHOG_HOST'));
	if (projectToken != null) console.warn(warnMissingConfig('POSTHOG_PROJECT_TOKEN'));
}

export const posthog =
	host != null && projectToken != null
		? new PostHog(projectToken, {
				host,
				enableExceptionAutocapture: true,
				logs: { serviceName: 'messenger-api' },
			})
		: undefined;

export const posthogLogger = posthog?.logger;
