const Groq = require('groq-sdk');
const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
const MODEL = process.env.GROQ_MODEL || 'openai/gpt-oss-120b';

function parseJSON(raw) {
  try { return JSON.parse(raw.replace(/```json|```/g, '').trim()); }
  catch { return null; }
}

// Lightweight SQL table extractor. Returns arrays {tablesUsed:[], affectedTables:[]}
function parseTablesFromSQL(sql) {
  if (!sql || typeof sql !== 'string') return { tablesUsed: [], affectedTables: [] };
  const s = sql.replace(/[`"\[\]]/g, ' ');
  const tables = new Set();
  const affected = new Set();
  const isWriteQuery = /\b(INSERT|UPDATE|DELETE|CREATE|DROP|ALTER|TRUNCATE)\b/i.test(s);

  // find FROM and JOIN targets
  const fromJoinRe = /\b(?:FROM|JOIN)\s+([\w.]+)/gi;
  let m;
  while ((m = fromJoinRe.exec(s)) !== null) tables.add(m[1]);

  // find INSERT INTO, UPDATE, DELETE FROM, CREATE TABLE, DROP TABLE, ALTER TABLE, TRUNCATE TABLE
  const mods = [
    {re:/\bINSERT\s+INTO\s+([\w.]+)/i, addAffected:true},
    {re:/\bUPDATE\s+([\w.]+)/i, addAffected:true},
    {re:/\bDELETE\s+FROM\s+([\w.]+)/i, addAffected:true},
    {re:/\bCREATE\s+TABLE\s+([\w.]+)/i, addAffected:true},
    {re:/\bDROP\s+TABLE\s+([\w.]+)/i, addAffected:true},
    {re:/\bALTER\s+TABLE\s+([\w.]+)/i, addAffected:true},
    {re:/\bTRUNCATE\s+TABLE\s+([\w.]+)/i, addAffected:true}
  ];
  for (const {re, addAffected} of mods) {
    let mm;
    while ((mm = re.exec(s)) !== null) {
      const name = mm[1];
      tables.add(name);
      if (addAffected) affected.add(name);
    }
  }

  // if no FROM/JOIN found but there's a single word followed by dot e.g. schema.table, try to capture table-like tokens
  if (tables.size === 0) {
    const tokenRe = /\b([a-zA-Z_]\w*(?:\.[a-zA-Z_]\w*)?)\b/g;
    let t;
    while ((t = tokenRe.exec(s)) !== null) {
      const tok = t[1];
      // crude filter: ignore common SQL keywords
      if (!/^SELECT|FROM|WHERE|JOIN|ON|GROUP|ORDER|BY|HAVING|LIMIT|INTO|VALUES|SET|AND|OR|NOT|AS|COUNT|SUM|AVG|MIN|MAX|CASE|WHEN|THEN|ELSE|END$/i.test(tok)) {
        // accept tokens that contain underscore or dot or are lowercase-ish
        if (/[_\.]/.test(tok) || /^[a-z][a-z0-9_]*$/i.test(tok)) tables.add(tok);
      }
    }
  }

  const tablesUsed = Array.from(tables);
  const affectedTables = isWriteQuery
    ? Array.from(affected)
    : (affected.size ? Array.from(affected) : tablesUsed);

  return { tablesUsed, affectedTables };
}
async function groqCall(systemPrompt, userContent, maxTokens = 1024, temperature = 0.1) {
  const completion = await groq.chat.completions.create({
    messages: [{ role: 'system', content: systemPrompt }, { role: 'user', content: userContent }],
    model: MODEL, temperature,
    max_completion_tokens: maxTokens + 1000, // headroom for reasoning tokens
    response_format: { type: 'json_object' },
    ...(MODEL.includes('gpt-oss') && { reasoning_effort: 'low' })
  });
  return completion.choices[0]?.message?.content || '{}';
}

// DB-TYPE AWARE SQL GENERATION — generates for MySQL, PostgreSQL, SQLite separately
async function generateMultipleSQL(prompt, schemaContext = '', dbType = 'mysql') {
  const schemaSection = schemaContext ? `\nDatabase Schema:\n${schemaContext}\n` : '';
  const dbDialects = {
    mysql:      'MySQL 8.0 syntax (use LIMIT, IFNULL, NOW(), GROUP_CONCAT)',
    postgresql: 'PostgreSQL syntax (use LIMIT, COALESCE, NOW(), STRING_AGG, ILIKE)',
    sqlite:     'SQLite syntax (use LIMIT, IFNULL, datetime(), GROUP_CONCAT)'
  };
  const dialect = dbDialects[dbType] || dbDialects.mysql;

  const systemPrompt = `You are an expert SQL query generator specializing in ${dialect}.
${schemaSection}
First classify the input. isDataRequest is false for greetings, small talk, general sentences unrelated to data, gibberish, or text not written in English. In that case return only {"isDataRequest":false}.
Otherwise set isDataRequest true and read every table, column, type and key in the schema before writing SQL.
schemaRelated is true only if the request can be answered with the given schema. If true, use only its exact table and column names and join on its keys. If false or no schema is given, still write SQL using sensible assumed names.
Return exactly 3 different queries, ordered best first. Labels: "Best", "Normal", "Alternative". In "description" say why it holds that rank compared with the other two. Give 2-3 advantages in "pros". Write everything in English and keep text short.
Use dialect-specific syntax and functions when possible for ${dbType.toUpperCase()}.
For every alternative, include accurate tablesUsed and affectedTables arrays.
For SELECT queries, affectedTables should list the tables involved in the read operation.
Return ONLY valid JSON, no markdown:
{
  "isDataRequest": true,
  "schemaRelated": true,
  "alternatives": [
    {
      "label": "Straightforward",
      "description": "Simple, readable approach using basic SQL",
      "sql": "...",
      "queryType": "SELECT|INSERT|UPDATE|DELETE|CREATE|DROP|OTHER",
      "tablesUsed": ["table1"],
      "columnsUsed": ["col1"],
      "affectedTables": [],
      "estimatedRows": "~N rows or description",
      "estimatedAffectedRows": "0 rows affected",
      "optimizationProfile": {
        "executionSpeed": "Fast|Medium|Slow",
        "memoryUsage": "Low|Medium|High",
        "cpuUsage": "Low|Medium|High",
        "indexFriendly": true,
        "scalability": "Good|Average|Poor",
        "readability": "High|Medium|Low",
        "overallScore": 85
      },
      "pros": ["Easy to understand"],
      "cons": ["May not handle NULLs"],
      "difficulty": "Easy|Medium|Hard",
      "difficultyReason": "Uses basic JOIN and GROUP BY",
      "concepts": ["JOIN", "GROUP BY", "AVG"],
      "explanation": "This query joins Department and Employee tables...",
      "stepByStep": ["Step 1: Join tables", "Step 2: Group by dept"],
      "validationStatus": "valid",
      "validationNotes": "Valid SQL syntax"
    }
  ],
  "recommendedIndex": 0,
  "recommendedReason": "Best for most use cases"
}`;

    const raw = await groqCall(systemPrompt, `Generate 3 ${dbType.toUpperCase()} SQL alternatives for: ${prompt}`, 3500, 0.2);
    const parsed = parseJSON(raw);
    if (parsed?.isDataRequest === false) return parsed;
    if (!parsed?.alternatives?.length) throw new Error('The AI returned an incomplete response. Please try again.');
    // Post-process alternatives to ensure tablesUsed and affectedTables are present
    try {
      parsed.alternatives = (parsed.alternatives || []).map(a => {
        const sql = (a.sql || '').toString();
        const inferred = parseTablesFromSQL(sql);
        return {
          ...a,
          tablesUsed: Array.isArray(a.tablesUsed) && a.tablesUsed.length ? a.tablesUsed : inferred.tablesUsed,
          affectedTables: Array.isArray(a.affectedTables) && a.affectedTables.length ? a.affectedTables : inferred.affectedTables
        };
      });
    } catch (e) { console.warn('Table inference skipped:', e.message); }
  return parsed;
}

async function validateSQL(sql, schemaContext = '', dbType = 'mysql') {
  const schemaSection = schemaContext ? `\nDatabase Schema:\n${schemaContext}\n` : '';
  const raw = await groqCall(
    `You are a ${dbType} SQL validator.${schemaSection}
Return ONLY JSON:
{"isValid":true,"syntaxErrors":[],"schemaErrors":[],"warnings":[],"suggestions":[],"overallStatus":"valid","summary":"..."}`,
    `Validate this ${dbType} SQL: ${sql}`, 320
  );
  return parseJSON(raw) || { isValid:true, syntaxErrors:[], schemaErrors:[], warnings:[], suggestions:[], overallStatus:'valid', summary:'Validation inconclusive' };
}

async function explainSQL(sql) {
  const raw = await groqCall(
    'Explain SQL queries clearly. Return ONLY JSON: {"explanation":"...","clauses":["..."],"complexity":"Simple|Moderate|Complex","stepByStep":["step1","step2"],"learningPoints":["..."]}',
    `Explain: ${sql}`, 512
  );
  return parseJSON(raw) || { explanation: sql, clauses:[], complexity:'Unknown', stepByStep:[], learningPoints:[] };
}

async function optimizeSQL(sql, dbType = 'mysql') {
  const raw = await groqCall(
    `You are a ${dbType} optimization expert. Return ONLY JSON: {"optimizedSQL":"...","improvements":["..."],"performanceGain":"Low|Medium|High","indexRecommendations":["..."],"estimatedSpeedup":"..."}`,
    `Optimize this ${dbType} SQL: ${sql}`, 512
  );
  return parseJSON(raw) || { optimizedSQL:sql, improvements:[], performanceGain:'Low', indexRecommendations:[], estimatedSpeedup:'None' };
}

async function analyzeDifficulty(sql) {
  const raw = await groqCall(
    'Analyze SQL difficulty. Return ONLY JSON: {"difficulty":"Easy|Medium|Hard","reason":"...","concepts":["..."],"learningPoints":["..."]}',
    `Analyze: ${sql}`, 192
  );
  return parseJSON(raw) || { difficulty:'Easy', reason:'Basic query', concepts:[], learningPoints:[] };
}

async function autoFixSQL(sql = '', errorMessage = '', dbType = 'mysql', schemaContext = '') {
  const raw = await groqCall(
    `You fix ${dbType} syntax and runtime errors. Reply in English as JSON: {"fixedSQL":"...","reason":"why the error happened","changesMade":["..."]}. If no SQL is given, provide a corrected example and say it is an example.${schemaContext ? `\nSchema:\n${schemaContext}` : ''}`,
    `Error: ${errorMessage || 'not provided'}\nSQL: ${sql || 'not provided'}`, 900
  );
  const parsed = parseJSON(raw);
  if (!parsed?.fixedSQL) throw new Error('Could not produce a fix. Please try again.');
  return parsed;
}

// Fallback local parser for CREATE TABLE statements
function parseSchemaLocally(schemaText) {
  const tables = [];
  // Match CREATE TABLE statements - more flexible
  const tableRegex = /CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?[`"]?(\w+)[`"]?\s*\(([\s\S]*?)(?:;|\)[\s]*(?:;|$))/gi;
  let tableMatch;
  
  while ((tableMatch = tableRegex.exec(schemaText)) !== null) {
    const tableName = tableMatch[1];
    const columnsDef = tableMatch[2];
    const columns = [];
    
    // Split by comma, but be careful with function calls
    const lines = columnsDef.split(',').map(l => l.trim());
    
    for (const line of lines) {
      // Skip FOREIGN KEY, PRIMARY KEY, UNIQUE, CHECK constraints
      if (/^(?:FOREIGN|PRIMARY|UNIQUE|CHECK|CONSTRAINT|KEY|INDEX)/i.test(line)) continue;
      
      // Parse column definition
      const colParts = line.split(/\s+/);
      if (colParts.length < 2) continue;
      
      const colName = colParts[0].replace(/[`"]/g, '');
      const colType = colParts.slice(1).join(' ');
      
      const isPK = /PRIMARY\s+KEY/i.test(line);
      const isFK = /FOREIGN\s+KEY|REFERENCES/i.test(line);
      const refs = /REFERENCES\s+[`"]?(\w+)[`"]?/i.exec(line);
      
      columns.push({
        name: colName,
        type: colType.split(/\s(?:PRIMARY|FOREIGN|UNIQUE|NOT|NULL|DEFAULT|AUTO|CHECK|CONSTRAINT)/i)[0].trim(),
        isPrimaryKey: isPK,
        isForeignKey: isFK,
        references: refs ? refs[1] : null,
        nullable: !/NOT\s+NULL/i.test(line)
      });
    }
    
    if (columns.length > 0) {
      tables.push({ name: tableName, columns });
    }
  }
  return { tables };
}

async function parseSchemaFromText(schemaText) {
  if (!schemaText || schemaText.trim().length === 0) return { tables: [] };
  
  try {
    // Try AI parsing first (more accurate)
    const raw = await groqCall(
      'Parse schema and return ONLY JSON: {"tables":[{"name":"...","columns":[{"name":"...","type":"...","isPrimaryKey":false,"isForeignKey":false,"references":null,"nullable":true}]}]}',
      `Parse: ${schemaText}`, 1024, 0
    );
    const parsed = parseJSON(raw);
    if (parsed && parsed.tables && parsed.tables.length > 0) return parsed;
  } catch (err) {
    console.warn('Groq schema parsing failed, falling back to local parser:', err.message);
  }
  
  // Fallback to local regex parser
  const localParsed = parseSchemaLocally(schemaText);
  return localParsed && localParsed.tables.length > 0 ? localParsed : { tables: [] };
}

async function profileQuery(sql, schemaContext = '', dbType = 'mysql') {
  const schemaSection = schemaContext ? `\nSchema:\n${schemaContext}` : '';
  const raw = await groqCall(
    `Database performance expert for ${dbType}.${schemaSection}
Return ONLY JSON:
{"executionTimeEstimate":"< 1ms|1-10ms|10-100ms|100ms-1s|> 1s","memoryUsageEstimate":"Minimal|Low|Medium|High|Very High","cpuUsageEstimate":"Low|Medium|High","ioOperations":"Few|Moderate|Many","indexUsage":"Full Index Scan|Partial Index|No Index (Full Table Scan)","joinComplexity":"None|Simple|Complex|Cartesian Risk","scalabilityScore":80,"bottlenecks":["..."],"indexSuggestions":["CREATE INDEX ..."],"overallPerformance":"Excellent|Good|Fair|Poor","explanation":"..."}`,
    `Profile for ${dbType}: ${sql}`, 512
  );
  return parseJSON(raw) || { executionTimeEstimate:'Unknown', memoryUsageEstimate:'Unknown', cpuUsageEstimate:'Unknown', ioOperations:'Unknown', indexUsage:'Unknown', joinComplexity:'None', scalabilityScore:50, bottlenecks:[], indexSuggestions:[], overallPerformance:'Unknown', explanation:'Unavailable' };
}

async function detectDanger(sql) {
  const patterns = [
    { pattern: /\bDROP\s+(TABLE|DATABASE|INDEX|VIEW)\b/i, reason:'DROP permanently deletes database objects', level:'CRITICAL' },
    { pattern: /\bTRUNCATE\b/i, reason:'TRUNCATE removes ALL rows instantly', level:'HIGH' },
    { pattern: /\bDELETE\b(?![\s\S]*\bWHERE\b)/i, reason:'DELETE without WHERE erases entire table', level:'HIGH' },
    { pattern: /\bUPDATE\b(?![\s\S]*\bWHERE\b)/i, reason:'UPDATE without WHERE modifies every row', level:'HIGH' },
    { pattern: /\bALTER\s+TABLE\b/i, reason:'ALTER TABLE changes structure — may break data', level:'MEDIUM' },
    { pattern: /\bDROP\s+DATABASE\b/i, reason:'DROP DATABASE destroys everything', level:'CRITICAL' },
  ];
  for (const { pattern, reason, level } of patterns) {
    if (pattern.test(sql)) return { isDangerous:true, reason, riskLevel:level };
  }
  if (/\bDELETE\b/i.test(sql)) return { isDangerous:true, reason:'DELETE — verify WHERE clause', riskLevel:'MEDIUM' };
  return { isDangerous:false, reason:'', riskLevel:'LOW' };
}

module.exports = {
  generateMultipleSQL, validateSQL, explainSQL, optimizeSQL,
  analyzeDifficulty, autoFixSQL, parseSchemaFromText,
  profileQuery, detectDanger,
  // exported for testing
  parseTablesFromSQL
};
