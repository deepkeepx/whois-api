'use strict';

const SUCCESS = 0;
const FAILURE = 1;

function ok(msg, data) {
	return {
		code: SUCCESS,
		msg: msg || '查询成功',
		data: data === undefined ? null : data
	};
}

function fail(msg, data) {
	return {
		code: FAILURE,
		msg: msg || '查询失败',
		data: data === null || data === undefined ? null : data
	};
}

module.exports = {
	SUCCESS,
	FAILURE,
	ok,
	fail
};