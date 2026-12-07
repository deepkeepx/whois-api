'use strict';

const Router = require('@koa/router');
const controller = require('../controllers/whoisController');

const router = new Router();

router.get('/health', controller.health);
router.get('/whois', controller.lookup);

module.exports = router;