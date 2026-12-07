'use strict';

function pad(n) {
	return String(n).padStart(2, '0');
}

function normalizeDate(str) {
	if (!str) {
		return '';
	}
	const cleaned = str.replace(/\s*\([^)]*\)\s*/g, ' ').trim();
	if (cleaned.length === 0) {
		return '';
	}
	const hasZone = /(Z|[+-]\d{2}:?\d{2})$/i.test(cleaned);
	const candidate = hasZone ? cleaned : `${cleaned} UTC`;
	const d = new Date(candidate);
	if (Number.isNaN(d.getTime())) {
		const fallback = new Date(cleaned);
		if (Number.isNaN(fallback.getTime())) {
			return str.slice(0, 64);
		}
		return formatUtc(fallback);
	}
	return formatUtc(d);
}

function formatUtc(d) {
	return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())} ` +
		`${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}`;
}

module.exports = {
	normalizeDate
};