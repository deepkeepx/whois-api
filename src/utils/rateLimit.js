'use strict';

class RateLimiter {
	constructor(windowMs, max) {
		this.windowMs = windowMs;
		this.max = max;
		this.buckets = new Map();
		this.timer = setInterval(() => this.sweep(), windowMs);
		this.timer.unref();
	}
	hit(key) {
		const now = Date.now();
		const bucket = this.buckets.get(key);
		if (!bucket || bucket.reset < now) {
			this.buckets.set(key, {
				count: 1,
				reset: now + this.windowMs
			});
			return {
				allowed: true,
				remaining: this.max - 1,
				reset: now + this.windowMs
			};
		}
		bucket.count += 1;
		const allowed = bucket.count <= this.max;
		return {
			allowed,
			remaining: Math.max(0, this.max - bucket.count),
			reset: bucket.reset
		};
	}
	sweep() {
		const now = Date.now();
		for (const [key, bucket] of this.buckets) {
			if (bucket.reset < now) {
				this.buckets.delete(key);
			}
		}
	}
	clear() {
		this.buckets.clear();
	}
}

module.exports = RateLimiter;