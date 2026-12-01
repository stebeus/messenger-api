import { PostHog } from 'posthog-node';

import { config } from '#config.ts';

const { host, projectToken } = config.posthog;

if (!(projectToken && host) && config.env !== 'production') {
	for (const variable of [
		...(projectToken ? [] : ['POSTHOG_PROJECT_TOKEN']),
		...(host ? [] : ['POSTHOG_HOST']),
	]) {
		console.warn(
			`${variable} variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once ${variable} is configured`,
		);
	}
}

export const posthog =
	projectToken && host
		? new PostHog(projectToken, { enableExceptionAutocapture: true, host })
		: undefined;
