import process from 'node:process';

import { createServer } from './app.ts';
import { config } from './config.ts';
import { posthog } from './lib/posthog.ts';
import { shutdownPosthogLogs } from './lib/posthog-logs.ts';

const server = createServer(config.app.port);

const shutdown = async () => {
	await Promise.race([
		Promise.all([posthog?.shutdown(3000).catch(() => {}), shutdownPosthogLogs()]),
		new Promise<void>((resolve) => setTimeout(resolve, 3000)),
	]);
	server.close();
};

process.once('SIGINT', shutdown);
process.once('SIGTERM', shutdown);
