const QueryHistory = require('../models/QueryHistory');
const DBSchema = require('../models/DBSchema');
const User = require('../models/User');
const {
  generateMultipleSQL, validateSQL, explainSQL, optimizeSQL,
  analyzeDifficulty, autoFixSQL, detectDanger, profileQuery
} = require('../utils/groqService');
const { checkQueryPermission } = require('../middleware/rbac');

async function getSchemaContext(schemaId, userId) {
  if (!schemaId) return '';
  const schema = await DBSchema.findOne({ _id: schemaId, user: userId });
  return schema ? (schema.rawSchema || JSON.stringify(schema.tables)) : '';
}

exports.generateQuery = async (req, res) => {
  try {
    const { prompt, schemaId, dbType = 'mysql' } = req.body;
    const schemaContext = await getSchemaContext(schemaId, req.user._id);

    const multiResult = await generateMultipleSQL(prompt, schemaContext, dbType);
    if (multiResult.isDataRequest === false) {
      return res.status(422).json({ error: 'This is not a database query. Please describe the data you need, in English.' });
    }
    const alternatives = multiResult.alternatives || [];
    const schemaWarning = !schemaContext
      ? 'This query is not based on a schema (none selected). Table and column names are assumed.'
      : multiResult.schemaRelated === false
        ? 'This request is not related to the selected schema. Table and column names are assumed.'
        : '';
    const recommended = alternatives[multiResult.recommendedIndex || 0] || alternatives[0];
    if (!recommended) return res.status(500).json({ error: 'AI did not return SQL alternatives.' });

    const rbac = checkQueryPermission(recommended.sql, req.user);
    const dangerChecks = await Promise.all(alternatives.map(a => detectDanger(a.sql || '')));

    let validation = {
      overallStatus: 'valid', syntaxErrors: [], schemaErrors: [], warnings: [], suggestions: [], summary: 'Validation skipped.'
    };
    let perfProfile = {
      executionTimeEstimate: 'Unknown', memoryUsageEstimate: 'Unknown', cpuUsageEstimate: 'Unknown', ioOperations: 'Unknown', indexUsage: 'Unknown', joinComplexity: 'None', scalabilityScore: 50, bottlenecks: [], indexSuggestions: [], overallPerformance: 'Unknown', explanation: 'Profiling skipped due to API limitations.'
    };

    try { validation = await validateSQL(recommended.sql, schemaContext, dbType); }
    catch (err) { console.warn('Validation skipped:', err.message); }

    try { perfProfile = await profileQuery(recommended.sql, schemaContext, dbType); }
    catch (err) { console.warn('Performance profiling skipped:', err.message); }

    const enrichedAlts = alternatives.map((alt, i) => ({
      ...alt,
      isDangerous: dangerChecks[i]?.isDangerous || false,
      dangerReason: dangerChecks[i]?.reason || '',
      riskLevel: dangerChecks[i]?.riskLevel || 'LOW',
      performanceProfile: i === (multiResult.recommendedIndex || 0) ? perfProfile : null
    }));

    const history = await QueryHistory.create({
      user: req.user._id, prompt,
      generatedSQL: recommended.sql,
      explanation: recommended.explanation || recommended.description || '',
      queryType: recommended.queryType || 'SELECT',
      difficulty: recommended.difficulty || 'Easy',
      difficultyReason: recommended.difficultyReason || '',
      concepts: recommended.concepts || [],
      alternatives: enrichedAlts,
      recommendedIndex: multiResult.recommendedIndex || 0,
      recommendedReason: multiResult.recommendedReason || '',
      tablesUsed: recommended.tablesUsed || [],
      columnsUsed: recommended.columnsUsed || [],
      affectedTables: recommended.affectedTables || [],
      estimatedRows: recommended.estimatedRows || 'Unknown',
      validationStatus: validation.overallStatus || 'valid',
      validationErrors: validation.syntaxErrors || [],
      validationWarnings: validation.warnings || [],
      schemaErrors: validation.schemaErrors || [],
      isDangerous: dangerChecks[multiResult.recommendedIndex || 0]?.isDangerous || false,
      dangerReason: dangerChecks[multiResult.recommendedIndex || 0]?.reason || '',
      riskLevel: dangerChecks[multiResult.recommendedIndex || 0]?.riskLevel || 'LOW',
      rbacBlocked: !rbac.allowed, rbacReason: rbac.reason || '',
      performanceProfile: perfProfile,
      dbType, schemaId: schemaId || undefined
    });

    const user = await User.findByIdAndUpdate(req.user._id, { $inc: { queryCount: 1 } }, { new: true });

    res.json({
      success: true,
      data: {
        historyId: history._id,
        schemaWarning,
        totalQueries: user.queryCount,
        alternatives: enrichedAlts,
        recommendedIndex: multiResult.recommendedIndex || 0,
        recommendedReason: multiResult.recommendedReason || '',
        recommended: {
          sql: recommended.sql, queryType: recommended.queryType,
          tablesUsed: recommended.tablesUsed || [],
          columnsUsed: recommended.columnsUsed || [],
          affectedTables: recommended.affectedTables || [],
          estimatedRows: recommended.estimatedRows || 'Unknown',
          estimatedAffectedRows: recommended.estimatedAffectedRows || 'Unknown',
          explanation: recommended.explanation || '',
          stepByStep: recommended.stepByStep || [],
          difficulty: recommended.difficulty,
          concepts: recommended.concepts || [],
          optimizationProfile: recommended.optimizationProfile
        },
        validation: {
          status: validation.overallStatus,
          syntaxErrors: validation.syntaxErrors || [],
          schemaErrors: validation.schemaErrors || [],
          warnings: validation.warnings || [],
          suggestions: validation.suggestions || [],
          summary: validation.summary || ''
        },
        danger: dangerChecks[multiResult.recommendedIndex || 0],
        rbac: { allowed: rbac.allowed, reason: rbac.reason || '', requiredRole: rbac.requiredRole || null },
        performanceProfile: perfProfile,
        dbType
      }
    });
  } catch (err) {
    console.error('Generate error:', err);
    const message = err?.message || 'Failed to generate SQL.';
    const isRateLimit = err?.status === 429 || /rate limit/i.test(message);
    return res.status(isRateLimit ? 503 : 500).json({
      error: isRateLimit
        ? 'Groq is temporarily rate-limited. Please wait a few minutes and try again.'
        : `Failed to generate SQL. ${message}`
    });
  }
};

exports.explainQuery = async (req, res) => {
  try {
    const { sql } = req.body;
    if (!sql) return res.status(400).json({ error: 'SQL required.' });
    res.json({ success: true, data: await explainSQL(sql) });
  } catch { res.status(500).json({ error: 'Failed to explain SQL.' }); }
};

exports.optimizeQuery = async (req, res) => {
  try {
    const { sql, historyId, dbType = 'mysql' } = req.body;
    if (!sql) return res.status(400).json({ error: 'SQL required.' });
    const result = await optimizeSQL(sql, dbType);
    if (historyId) await QueryHistory.findByIdAndUpdate(historyId, { isOptimized: true, optimizedSQL: result.optimizedSQL });
    res.json({ success: true, data: result });
  } catch { res.status(500).json({ error: 'Failed to optimize.' }); }
};

exports.autoFixQuery = async (req, res) => {
  try {
    const { sql, errorMessage, schemaId, dbType = 'mysql' } = req.body;
    if (!sql && !errorMessage) return res.status(400).json({ error: 'Paste an error message or SQL.' });
    const ctx = await getSchemaContext(schemaId, req.user._id);
    res.json({ success: true, data: await autoFixSQL(sql, errorMessage, dbType, ctx) });
  } catch (err) { res.status(500).json({ error: `Failed to fix SQL. ${err.message}` }); }
};

exports.getQueryCount = (req, res) => res.json({ success: true, data: { totalQueries: req.user.queryCount || 0 } });

exports.detectDangerQuery = async (req, res) => {
  try {
    const { sql } = req.body;
    if (!sql) return res.status(400).json({ error: 'SQL required.' });
    res.json({ success: true, data: await detectDanger(sql) });
  } catch { res.status(500).json({ error: 'Failed to analyze.' }); }
};

exports.validateQuery = async (req, res) => {
  try {
    const { sql, schemaId, dbType = 'mysql' } = req.body;
    if (!sql) return res.status(400).json({ error: 'SQL required.' });
    const ctx = await getSchemaContext(schemaId, req.user._id);
    res.json({ success: true, data: await validateSQL(sql, ctx, dbType) });
  } catch { res.status(500).json({ error: 'Failed to validate.' }); }
};

exports.profileQueryEndpoint = async (req, res) => {
  try {
    const { sql, schemaId, dbType = 'mysql' } = req.body;
    if (!sql) return res.status(400).json({ error: 'SQL required.' });
    const ctx = await getSchemaContext(schemaId, req.user._id);
    res.json({ success: true, data: await profileQuery(sql, ctx, dbType) });
  } catch { res.status(500).json({ error: 'Failed to profile.' }); }
};

exports.checkRBAC = async (req, res) => {
  try {
    const { sql } = req.body;
    if (!sql) return res.status(400).json({ error: 'SQL required.' });
    const result = checkQueryPermission(sql, req.user);
    res.json({ success: true, data: { ...result, userRole: req.user.role, permissions: req.user.permissions } });
  } catch { res.status(500).json({ error: 'Failed to check permissions.' }); }
};

exports.analyzeDifficultyQuery = async (req, res) => {
  try {
    const { sql } = req.body;
    if (!sql) return res.status(400).json({ error: 'SQL required.' });
    res.json({ success: true, data: await analyzeDifficulty(sql) });
  } catch { res.status(500).json({ error: 'Failed to analyze difficulty.' }); }
};
