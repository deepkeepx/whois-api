'use strict';

const config = require('../config');
const {
	FIELD_RULES,
	DATE_FIELDS,
	STATUS_KEYS,
	NAMESERVER_KEYS,
	FORBIDDEN_KEYS
} = require('../constants/fieldRules');
const {
	normalizeDate
} = require('../utils/time');

function buildKeyIndex() {
	const index = new Map();
	for (const [field, keys] of Object.entries(FIELD_RULES)) {
		for (const key of keys) {
			index.set(key, field);
		}
	}
	return index;
}

const KEY_INDEX = buildKeyIndex();

function isForbiddenKey(key) {
	const lower = key.toLowerCase();
	return FORBIDDEN_KEYS.some((item) => lower.includes(item));
}

function matchField(key) {
	const lower = key.toLowerCase();
	for (const [candidate, field] of KEY_INDEX) {
		if (lower === candidate || lower.endsWith(` ${candidate}`) || lower.startsWith(`${candidate}:`)) {
			return field;
		}
	}
	return null;
}

function parse(raw) {
	const result = {
		domainName: '',
		registrar: '',
		registrarWhois: '',
		createDate: '',
		updateDate: '',
		expiryDate: '',
		status: [],
		nameservers: [],
		raw: raw.slice(0, config.parser.maxRawEcho)
	};

	const lines = raw.split(/\r?\n/).slice(0, config.parser.maxLines);
	let currentKey = '';
	let currentField = '';

	for (const line of lines) {
		const trimmed = line.trim();
		if (trimmed.length === 0) {
			continue;
		}
		if (trimmed.startsWith('%') || trimmed.startsWith('>>>') || trimmed.startsWith('<<')) {
			continue;
		}

		const colonIndex = trimmed.indexOf(':');
		if (colonIndex > 0 && colonIndex < 64) {
			const key = trimmed.slice(0, colonIndex).trim();
			const value = trimmed.slice(colonIndex + 1).trim();
			if (isForbiddenKey(key)) {
				continue;
			}
			const field = matchField(key);
			currentKey = key;
			currentField = field || '';
			if (!field) {
				continue;
			}
			applyField(result, field, value);
			continue;
		}

		if (currentField && (trimmed.startsWith('-') || /^\s/.test(line))) {
			appendContinuation(result, currentField, trimmed);
		}
	}

	result.status = dedupe(result.status);
	result.nameservers = dedupe(result.nameservers);
	return result;
}

function applyField(result, field, value) {
	if (!value) {
		return;
	}
	if (STATUS_KEYS.some((k) => field.includes(k.toLowerCase())) || field === 'status') {
		result.status.push(value);
		return;
	}
	if (NAMESERVER_KEYS.some((k) => field.includes(k.toLowerCase())) || field === 'nameservers') {
		result.nameservers.push(value.toLowerCase());
		return;
	}
	if (DATE_FIELDS.includes(field)) {
		result[field] = normalizeDate(value);
		return;
	}
	if (!result[field]) {
		result[field] = value;
	}
}

function appendContinuation(result, field, value) {
	if (STATUS_KEYS.some((k) => field.includes(k.toLowerCase())) || field === 'status') {
		result.status.push(value);
		return;
	}
	if (NAMESERVER_KEYS.some((k) => field.includes(k.toLowerCase())) || field === 'nameservers') {
		result.nameservers.push(value.toLowerCase());
		return;
	}
	if (typeof result[field] === 'string' && result[field].length > 0) {
		result[field] = `${result[field]} ${value}`.slice(0, 512);
	}
}

function dedupe(arr) {
	const seen = new Set();
	const out = [];
	for (const item of arr) {
		const key = item.toLowerCase();
		if (!seen.has(key)) {
			seen.add(key);
			out.push(item);
		}
		if (out.length >= config.parser.maxArrayItems) {
			break;
		}
	}
	return out;
}

module.exports = {
	parse
};