'use strict';

class Semaphore {
	constructor(maxActive, maxQueue) {
		this.maxActive = maxActive;
		this.maxQueue = maxQueue;
		this.active = 0;
		this.queue = [];
	}
	acquire() {
		if (this.active < this.maxActive) {
			this.active += 1;
			return Promise.resolve(true);
		}
		if (this.queue.length >= this.maxQueue) {
			return Promise.reject(new Error('too many pending requests'));
		}
		return new Promise((resolve, reject) => {
			this.queue.push({
				resolve,
				reject
			});
		});
	}
	release() {
		const next = this.queue.shift();
		if (next) {
			next.resolve(true);
			return;
		}
		if (this.active > 0) {
			this.active -= 1;
		}
	}
	rejectAll(err) {
		while (this.queue.length > 0) {
			const item = this.queue.shift();
			item.reject(err);
		}
	}
	stats() {
		return {
			active: this.active,
			queued: this.queue.length
		};
	}
}

module.exports = Semaphore;