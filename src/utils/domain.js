'use strict';

const DOMAIN_RE = /^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\.[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)+$/;
const HOSTNAME_RE = /^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\.[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)*$/;
const IP_RE = /^(\d{1,3}\.){3}\d{1,3}$/;
const MAX_LENGTH = 253;

const BLOCKED_HOSTS = new Set([
	'localhost',
	'ip6-localhost',
	'ip6-loopback',
	'metadata',
	'metadata.google.internal',
	'169.254.169.254',
	'100.100.100.200'
]);

function normalizeDomain(input) {
	if (typeof input !== 'string') {
		return null;
	}
	const trimmed = input.trim().toLowerCase();
	if (trimmed.length === 0 || trimmed.length > MAX_LENGTH) {
		return null;
	}
	if (/[\u0000-\u0020\u007f]/.test(trimmed)) {
		return null;
	}
	if (trimmed.includes('@') || trimmed.includes('/') || trimmed.includes(':')) {
		return null;
	}
	if (!DOMAIN_RE.test(trimmed)) {
		return null;
	}
	return trimmed;
}

function isSafeHost(host) {
	if (typeof host !== 'string') {
		return false;
	}
	const value = host.trim().toLowerCase();
	if (value.length === 0 || value.length > MAX_LENGTH) {
		return false;
	}
	if (IP_RE.test(value) || BLOCKED_HOSTS.has(value)) {
		return false;
	}
	return HOSTNAME_RE.test(value);
}

module.exports = {
	normalizeDomain,
	isSafeHost,
	MAX_LENGTH
};