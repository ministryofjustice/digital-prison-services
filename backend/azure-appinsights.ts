import { flushTelemetry, initialiseTelemetry, telemetry } from '@ministryofjustice/hmpps-azure-telemetry'
import applicationVersion from './application-version'
import ignoreNotFoundErrors from './telemetryProcessors/ignoreNotFound'

const { packageData, buildNumber } = applicationVersion

// Must be imported before express, http and bunyan are loaded so OpenTelemetry can instrument them
initialiseTelemetry({
  serviceName: packageData.name,
  serviceVersion: buildNumber,
  connectionString: process.env.APPLICATIONINSIGHTS_CONNECTION_STRING,
  debug: process.env.DEBUG_TELEMETRY === 'true',
})
  .addFilter(
    telemetry.processors.filterSpanWherePath([
      '/health',
      '/ping',
      '/info',
      '/assets/*',
      '/static/*',
      '/images/*',
      '/app/bundle.js',
      '/favicon.ico',
    ]),
  )
  .addFilter(ignoreNotFoundErrors)
  .addModifier(telemetry.processors.enrichSpanNameWithHttpRoute())
  .startRecording()

const shutdown = async () => {
  await flushTelemetry()
  process.exit(0)
}

process.on('SIGTERM', () => shutdown())
process.on('SIGINT', () => shutdown())
