const express = require('express');
const router = express.Router();
const {
  generateQuery, explainQuery, optimizeQuery, autoFixQuery,
  detectDangerQuery, validateQuery, profileQueryEndpoint,
  checkRBAC, analyzeDifficultyQuery, getQueryCount
} = require('../controllers/queryController');
const { protect } = require('../middleware/auth');
const { rbacMiddleware } = require('../middleware/rbac');
const { sanitizeInput, validateQuery: validateQueryInput } = require('../middleware/validate');

router.use(protect, rbacMiddleware);

router.get('/count', getQueryCount);
router.post('/generate',    sanitizeInput, validateQueryInput, generateQuery);
router.post('/explain',     sanitizeInput, explainQuery);
router.post('/optimize',    sanitizeInput, optimizeQuery);
router.post('/autofix',     sanitizeInput, autoFixQuery);
router.post('/danger',      sanitizeInput, detectDangerQuery);
router.post('/validate',    sanitizeInput, validateQuery);
router.post('/profile',     sanitizeInput, profileQueryEndpoint);
router.post('/rbac-check',  sanitizeInput, checkRBAC);
router.post('/difficulty',  sanitizeInput, analyzeDifficultyQuery);

module.exports = router;
