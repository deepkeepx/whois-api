'use strict';

const config = require('../config');
const logger = require('../utils/logger');
const socketClient = require('./socketClient');
const parser = require('./parser');
const cache = require('../utils/cache');
const {
	resolveServer
} = require('../constants/tldServers');
const {
	normalizeDomain
} = require('../utils/domain');

const cacheStore = new cache(config.cache.maxEntries, config.cache.ttl, config.cache.sweepInterval);
const pending = new Map();

async function lookup(domain) {
	const normalized = normalizeDomain(domain);
	if (!normalized) {
		const err = new Error('invalid domain');
		err.code = 'INVALID_DOMAIN';
		throw err;
	}

	const cached = cacheStore.get(normalized);
	if (cached) {
		return {
			...cached,
			cached: true
		};
	}

	if (pending.has(normalized)) {
		return pending.get(normalized);
	}

	const task = doLookup(normalized).finally(() => {
		pending.delete(normalized);
	});
	pending.set(normalized, task);
	return task;
}

async function doLookup(domain) {
	const server = resolveServer(domain);
	logger.debug(`querying ${domain} via ${server}`);
	const raw = await socketClient.query(server, domain);
	const parsed = parser.parse(raw);
	const result = {
		domain: domain,
		server: server,
		...parsed,
		cached: false
	};
	cacheStore.set(domain, result);
	return result;
}

function clear() {
	cacheStore.clear();
	pending.clear();
}

function stats() {
	return {
		cacheSize: cacheStore.size(),
		pending: pending.size,
		sockets: socketClient.stats()
	};
}

module.exports = {
	lookup,
	clear,
	stats
};