import { OTLPLogExporter } from '@opentelemetry/exporter-logs-otlp-http';
import { resourceFromAttributes } from '@opentelemetry/resources';
import { BatchLogRecordProcessor, LoggerProvider } from '@opentelemetry/sdk-logs';

import { config } from '#config.ts';

const { host, projectToken } = config.posthog;

const provider =
	host && projectToken
		? new LoggerProvider({
				resource: resourceFromAttributes({ 'service.name': 'messenger-api' }),
				processors: [
					new BatchLogRecordProcessor({
						exporter: new OTLPLogExporter({
							headers: { Authorization: `Bearer ${projectToken}` },
							url: `${host.replace(/\/$/, '')}/i/v1/logs`,
						}),
					}),
				],
			})
		: undefined;

export const posthogLogger = provider?.getLogger('messenger-api.posthog');

export const shutdownPosthogLogs = () => provider?.shutdown().catch(() => {});
