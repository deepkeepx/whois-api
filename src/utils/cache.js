'use strict';

class TtlCache {
	constructor(maxEntries, ttl, sweepInterval) {
		this.maxEntries = maxEntries;
		this.ttl = ttl;
		this.map = new Map();
		if (ttl > 0 && sweepInterval > 0) {
			this.timer = setInterval(() => this.sweep(), sweepInterval);
			this.timer.unref();
		}
	}
	get(key) {
		if (this.ttl === 0) {
			return undefined;
		}
		const hit = this.map.get(key);
		if (!hit) {
			return undefined;
		}
		if (hit.expire < Date.now()) {
			this.map.delete(key);
			return undefined;
		}
		return hit.value;
	}
	set(key, value) {
		if (this.ttl === 0) {
			return;
		}
		if (this.map.size >= this.maxEntries) {
			const oldest = this.map.keys().next().value;
			this.map.delete(oldest);
		}
		this.map.set(key, {
			value,
			expire: Date.now() + this.ttl * 1000
		});
	}
	delete(key) {
		this.map.delete(key);
	}
	sweep() {
		const now = Date.now();
		for (const [key, hit] of this.map) {
			if (hit.expire < now) {
				this.map.delete(key);
			}
		}
	}
	clear() {
		this.map.clear();
	}
	size() {
		return this.map.size;
	}
}

module.exports = TtlCache;