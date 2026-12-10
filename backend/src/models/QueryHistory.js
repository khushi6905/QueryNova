const mongoose = require('mongoose');

const alternativeSchema = new mongoose.Schema({
  label: String,
  description: String,
  sql: String,
  queryType: String,
  tablesUsed: [String],
  columnsUsed: [String],
  affectedTables: [String],
  estimatedRows: String,
  optimizationProfile: {
    executionSpeed: String,
    memoryUsage: String,
    cpuUsage: String,
    indexFriendly: Boolean,
    scalability: String,
    readability: String,
    overallScore: Number
  },
  pros: [String],
  cons: [String],
  difficulty: String,
  difficultyReason: String,
  concepts: [String],
  validationStatus: String,
  validationNotes: String,
  performanceProfile: mongoose.Schema.Types.Mixed
}, { _id: false });

const queryHistorySchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  prompt: { type: String, required: true, maxlength: 2000 },
  // Primary (recommended) query
  generatedSQL: { type: String, required: true },
  explanation: { type: String, default: '' },
  queryType: { type: String, enum: ['SELECT','INSERT','UPDATE','DELETE','CREATE','DROP','OTHER'], default: 'SELECT' },
  difficulty: { type: String, enum: ['Easy','Medium','Hard'], default: 'Easy' },
  difficultyReason: String,
  concepts: [String],
  // Multiple alternatives
  alternatives: [alternativeSchema],
  recommendedIndex: { type: Number, default: 0 },
  recommendedReason: String,
  // Tables & columns impact
  tablesUsed: [String],
  columnsUsed: [String],
  affectedTables: [String],
  estimatedRows: String,
  // Validation
  validationStatus: { type: String, enum: ['valid','warning','invalid'], default: 'valid' },
  validationErrors: [String],
  validationWarnings: [String],
  schemaErrors: [String],
  // Danger
  isDangerous: { type: Boolean, default: false },
  dangerReason: String,
  riskLevel: { type: String, enum: ['LOW','MEDIUM','HIGH','CRITICAL'], default: 'LOW' },
  // RBAC
  rbacBlocked: { type: Boolean, default: false },
  rbacReason: String,
  // Optimization
  isOptimized: { type: Boolean, default: false },
  optimizedSQL: String,
  // Performance profile
  performanceProfile: mongoose.Schema.Types.Mixed,
  // Execution
  executionStatus: { type: String, enum: ['pending','success','error','not_executed'], default: 'not_executed' },
  executionTime: Number,
  rowsAffected: Number,
  // Meta
  isFavorite: { type: Boolean, default: false },
  tags: [String],
  schemaId: { type: mongoose.Schema.Types.ObjectId, ref: 'DBSchema' }
}, { timestamps: true });

queryHistorySchema.index({ user: 1, createdAt: -1 });
queryHistorySchema.index({ user: 1, queryType: 1 });

module.exports = mongoose.model('QueryHistory', queryHistorySchema);
