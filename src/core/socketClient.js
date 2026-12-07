'use strict';

const net = require('net');
const config = require('../config');
const logger = require('../utils/logger');
const Semaphore = require('../utils/semaphore');
const {
	isSafeHost
} = require('../utils/domain');

const semaphore = new Semaphore(config.concurrency.maxActive, config.concurrency.maxQueue);
const activeSockets = new Set();

function query(host, payload) {
	if (!isSafeHost(host)) {
		return Promise.reject(new Error('unsafe host'));
	}
	return semaphore.acquire().then(() => {
		return new Promise((resolve, reject) => {
			const socket = new net.Socket();
			activeSockets.add(socket);
			let buffer = '';
			let settled = false;
			let totalBytes = 0;

			const cleanup = () => {
				activeSockets.delete(socket);
				semaphore.release();
				if (!socket.destroyed) {
					socket.destroy();
				}
			};

			const finish = (err, data) => {
				if (settled) {
					return;
				}
				settled = true;
				cleanup();
				if (err) {
					reject(err);
				} else {
					resolve(data);
				}
			};

			socket.setTimeout(config.socket.timeout, () => {
				finish(new Error('whois socket timeout'));
			});

			socket.on('error', (err) => {
				finish(err);
			});

			socket.on('close', () => {
				finish(null, buffer);
			});

			socket.on('data', (chunk) => {
				totalBytes += chunk.length;
				if (totalBytes > config.socket.maxBytes) {
					finish(new Error('whois response too large'));
					return;
				}
				buffer += chunk.toString('utf8');
			});

			socket.connect(43, host, () => {
				socket.write(`${payload}\r\n`);
			});
		});
	});
}

function destroyAll() {
	for (const socket of activeSockets) {
		socket.destroy();
	}
	activeSockets.clear();
}

function stats() {
	return semaphore.stats();
}

module.exports = {
	query,
	destroyAll,
	stats
};