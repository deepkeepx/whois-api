'use strict';

const TLD_SERVER_MAP = {
	com: 'whois.verisign-grs.com',
	net: 'whois.verisign-grs.com',
	org: 'whois.pir.org',
	info: 'whois.afilias.net',
	biz: 'whois.neulevel.biz',
	cn: 'whois.cnnic.cn',
	'com.cn': 'whois.cnnic.cn',
	'net.cn': 'whois.cnnic.cn',
	'org.cn': 'whois.cnnic.cn',
	io: 'whois.nic.io',
	co: 'whois.nic.co',
	me: 'whois.nic.me',
	tv: 'whois.nic.tv',
	cc: 'whois.nic.cc',
	dev: 'whois.nic.google',
	app: 'whois.nic.google',
	page: 'whois.nic.google',
	xyz: 'whois.nic.xyz',
	top: 'whois.nic.top',
	shop: 'whois.nic.shop',
	site: 'whois.nic.site',
	online: 'whois.nic.online',
	store: 'whois.nic.store',
	tech: 'whois.nic.tech',
	club: 'whois.nic.club',
	vip: 'whois.nic.vip',
	wang: 'whois.nic.wang'
};

const DEFAULT_SERVER = 'whois.iana.org';

function resolveServer(domain) {
	const labels = domain.split('.');
	if (labels.length >= 2) {
		const second = `${labels[labels.length - 2]}.${labels[labels.length - 1]}`;
		if (TLD_SERVER_MAP[second]) {
			return TLD_SERVER_MAP[second];
		}
	}
	const tld = labels[labels.length - 1];
	return TLD_SERVER_MAP[tld] || DEFAULT_SERVER;
}

module.exports = {
	TLD_SERVER_MAP,
	DEFAULT_SERVER,
	resolveServer
};