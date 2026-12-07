'use strict';

const resolver = require('../core/resolver');
const envelope = require('../utils/envelope');
const logger = require('../utils/logger');

async function lookup(ctx) {
	const domain = ctx.query.domain || ctx.query.q || ctx.params.domain;
	if (!domain) {
		ctx.status = 400;
		ctx.body = envelope.fail('缺少 domain 参数');
		return;
	}
	try {
		const data = await resolver.lookup(domain);
		ctx.status = 200;
		ctx.body = envelope.ok('查询成功', data);
	} catch (err) {
		if (err.code === 'INVALID_DOMAIN') {
			ctx.status = 400;
			ctx.body = envelope.fail('域名格式不合法');
			return;
		}
		logger.error(`lookup failed for ${domain}`, err);
		ctx.status = 502;
		ctx.body = envelope.fail('WHOIS 查询失败', {
			reason: err.message
		});
	}
}

async function health(ctx) {
	ctx.status = 200;
	ctx.body = envelope.ok('ok', resolver.stats());
}

module.exports = {
	lookup,
	health
};