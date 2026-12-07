'use strict';

const LEVELS = {
	error: 0,
	warn: 1,
	info: 2,
	debug: 3
};
const current = LEVELS[process.env.LOG_LEVEL] !== undefined ? LEVELS[process.env.LOG_LEVEL] : LEVELS.info;

function write(level, message, meta) {
	if (LEVELS[level] > current) {
		return;
	}
	const line = `${new Date().toISOString()} [${level.toUpperCase()}] ${message}`;
	if (meta !== undefined) {
		const detail = meta instanceof Error ? meta.stack : JSON.stringify(meta);
		process.stderr.write(`${line} ${detail}\n`);
		return;
	}
	process.stderr.write(`${line}\n`);
}

module.exports = {
	error: (msg, meta) => write('error', msg, meta),
	warn: (msg, meta) => write('warn', msg, meta),
	info: (msg, meta) => write('info', msg, meta),
	debug: (msg, meta) => write('debug', msg, meta)
};