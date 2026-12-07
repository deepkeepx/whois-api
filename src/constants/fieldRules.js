'use strict';

const FIELD_RULES = {
	domainName: ['domain name', 'domain'],
	registryDomainId: ['registry domain id'],
	registrar: ['registrar name', 'registrar'],
	registrarIANAId: ['registrar iana id', 'iana id'],
	registrarUrl: ['registrar url', 'registrar website'],
	registrarWhois: ['registrar whois server', 'whois server'],
	abuseEmail: ['registrar abuse contact email', 'abuse contact email', 'abuse-email'],
	abusePhone: ['registrar abuse contact phone', 'abuse contact phone', 'abuse-phone'],
	createDate: ['creation date', 'created date', 'registered on', 'registration time', 'registration date'],
	updateDate: ['updated date', 'last modified', 'last updated', 'last update of whois database'],
	expiryDate: ['registry expiry date', 'expiry date', 'expiration date', 'paid-till', 'expires on',
		'expiration time'
	],
	dnssec: ['dnssec', 'dnssec delegation signer'],
	registrantOrg: ['registrant organization', 'registrant name', 'owner organization'],
	registrantEmail: ['registrant email', 'registrant contact email'],
	adminName: ['admin name', 'admin-c'],
	techName: ['tech name', 'tech-c'],
	sponsor: ['sponsoring registrar', 'sponsor']
};

const DATE_FIELDS = ['createDate', 'updateDate', 'expiryDate'];

const STATUS_KEYS = ['domain status', 'status'];

const NAMESERVER_KEYS = ['name server', 'nserver', 'nameserver'];

const FORBIDDEN_KEYS = ['__proto__', 'constructor', 'prototype'];

module.exports = {
	FIELD_RULES,
	DATE_FIELDS,
	STATUS_KEYS,
	NAMESERVER_KEYS,
	FORBIDDEN_KEYS
};