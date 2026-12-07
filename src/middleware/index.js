'use strict';

const config = require('../config');
const logger = require('../utils/logger');
const envelope = require('../utils/envelope');
const RateLimiter = require('../utils/rateLimit');

const limiter = new RateLimiter(config.rateLimit.window, config.rateLimit.max);

async function errorBoundary(ctx, next) {
	try {
		await next();
	} catch (err) {
		logger.error('middleware error', err);
		ctx.status = err.status || 500;
		ctx.body = envelope.fail('服务器内部错误');
	}
}

async function securityHeaders(ctx, next) {
	ctx.set('X-Content-Type-Options', 'nosniff');
	ctx.set('X-Frame-Options', 'DENY');
	ctx.set('Referrer-Policy', 'no-referrer');
	ctx.set('Cache-Control', 'no-store');
	await next();
}

async function accessLog(ctx, next) {
	const start = Date.now();
	await next();
	const cost = Date.now() - start;
	logger.info(`${ctx.method} ${ctx.url} ${ctx.status} ${cost}ms`);
}

async function rateLimit(ctx, next) {
	const ip = ctx.ip || 'unknown';
	const result = limiter.hit(ip);
	ctx.set('X-RateLimit-Limit', String(config.rateLimit.max));
	ctx.set('X-RateLimit-Remaining', String(result.remaining));
	ctx.set('X-RateLimit-Reset', String(Math.ceil(result.reset / 1000)));
	if (!result.allowed) {
		ctx.status = 429;
		ctx.body = envelope.fail('请求过于频繁，请稍后再试');
		return;
	}
	await next();
}

async function notFound(ctx) {
	ctx.status = 404;
	ctx.body = envelope.fail('接口不存在');
}

module.exports = {
	errorBoundary,
	securityHeaders,
	accessLog,
	rateLimit,
	notFound
};