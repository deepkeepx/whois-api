'use strict';

function num(name, fallback, min, max) {
	const raw = process.env[name];
	if (raw === undefined || raw === '') {
		return fallback;
	}
	const parsed = Number(raw);
	if (!Number.isFinite(parsed)) {
		return fallback;
	}
	return Math.min(max, Math.max(min, parsed));
}

function bool(name, fallback) {
	const raw = process.env[name];
	if (raw === undefined || raw === '') {
		return fallback;
	}
	return raw === '1' || raw.toLowerCase() === 'true';
}

const config = {
	port: num('PORT', process.env.PORT || 8080, 1, 65535),
	trustProxy: bool('TRUST_PROXY', false),
	keys: [process.env.COOKIE_KEY || 'deepkeepx-whois-api-dev-key'],
	logLevel: process.env.LOG_LEVEL || 'info',
	heapWatchdogMb: num('HEAP_WATCHDOG_MB', 512, 0, 8192),
	heapWatchdogInterval: num('HEAP_WATCHDOG_INTERVAL', 30000, 5000, 600000),
	socket: {
		timeout: num('WHOIS_TIMEOUT', 8000, 1000, 30000),
		maxBytes: num('WHOIS_MAX_BYTES', 262144, 4096, 4194304),
		maxLineLength: num('WHOIS_MAX_LINE', 512, 64, 4096)
	},
	parser: {
		maxLines: num('WHOIS_MAX_LINES', 4000, 100, 50000),
		maxArrayItems: num('WHOIS_MAX_ARRAY', 64, 4, 512),
		maxRawEcho: num('WHOIS_MAX_RAW_ECHO', 16384, 0, 262144)
	},
	cache: {
		ttl: num('CACHE_TTL', 900, 0, 86400),
		maxEntries: num('CACHE_MAX_ENTRIES', 2000, 10, 100000),
		sweepInterval: num('CACHE_SWEEP_INTERVAL', 60000, 5000, 3600000)
	},
	concurrency: {
		maxActive: num('MAX_CONCURRENCY', 32, 1, 512),
		maxQueue: num('MAX_QUEUE', 128, 0, 4096)
	},
	rateLimit: {
		window: num('RATE_WINDOW', 60000, 1000, 3600000),
		max: num('RATE_MAX', 60, 1, 100000)
	},
	server: {
		headersTimeout: num('HEADERS_TIMEOUT', 10000, 1000, 120000),
		requestTimeout: num('REQUEST_TIMEOUT', 30000, 1000, 300000),
		keepAliveTimeout: num('KEEP_ALIVE_TIMEOUT', 5000, 1000, 120000),
		maxRequestsPerSocket: num('MAX_REQUESTS_PER_SOCKET', 100, 1, 10000),
		maxHeadersCount: num('MAX_HEADERS_COUNT', 64, 1, 1000),
		shutdownTimeout: num('SHUTDOWN_TIMEOUT', 10000, 1000, 60000)
	}
};

module.exports = config;