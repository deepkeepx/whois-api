'use strict';

const Koa = require('koa');
const http = require('http');
const config = require('./src/config');
const logger = require('./src/utils/logger');
const middleware = require('./src/middleware');
const routes = require('./src/routes');
const socketClient = require('./src/core/socketClient');
const resolver = require('./src/core/resolver');

const app = new Koa();

app.proxy = config.trustProxy;
app.keys = config.keys;

app.use(middleware.errorBoundary);
app.use(middleware.securityHeaders);
app.use(middleware.accessLog);
app.use(middleware.rateLimit);

app.use(routes.routes());
app.use(routes.allowedMethods());

app.use(middleware.notFound);

const server = http.createServer(app.callback());

server.headersTimeout = config.server.headersTimeout;
server.requestTimeout = config.server.requestTimeout;
server.keepAliveTimeout = config.server.keepAliveTimeout;
server.maxRequestsPerSocket = config.server.maxRequestsPerSocket;
server.maxHeadersCount = config.server.maxHeadersCount;

server.listen(config.port, () => {
	logger.info(`whois-api listening on port ${config.port}`);
});

let shuttingDown = false;

function shutdown(signal) {
	if (shuttingDown) {
		return;
	}
	shuttingDown = true;
	logger.info(`${signal} received, shutting down gracefully`);
	server.close(() => {
		socketClient.destroyAll();
		resolver.clear();
		logger.info('shutdown complete');
		process.exit(0);
	});
	setTimeout(() => {
		logger.warn('graceful shutdown timed out, forcing exit');
		socketClient.destroyAll();
		process.exit(1);
	}, config.server.shutdownTimeout).unref();
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

process.on('unhandledRejection', (reason) => {
	logger.error('unhandled rejection', reason);
});

process.on('uncaughtException', (err) => {
	logger.error('uncaught exception', err);
	shutdown('uncaughtException');
});

if (config.heapWatchdogMb > 0) {
	setInterval(() => {
		const used = process.memoryUsage().heapUsed;
		if (used > config.heapWatchdogMb * 1024 * 1024) {
			logger.warn(`heap used ${(used / 1024 / 1024).toFixed(1)}MB exceeds threshold, forcing gc`);
			if (global.gc) {
				global.gc();
			}
			resolver.clear();
		}
	}, config.heapWatchdogInterval).unref();
}