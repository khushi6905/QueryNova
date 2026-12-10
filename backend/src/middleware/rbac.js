// Map SQL command → permission key
const SQL_TO_PERM = {
  SELECT:   'canSelect',
  INSERT:   'canInsert',
  UPDATE:   'canUpdate',
  DELETE:   'canDelete',
  CREATE:   'canCreate',
  DROP:     'canDrop',
  ALTER:    'canAlter',
  TRUNCATE: 'canTruncate',
  GRANT:    'canDrop',
  REVOKE:   'canDrop'
};

const checkQueryPermission = (sql, user) => {
  const firstWord = sql.trim().toUpperCase().split(/\s+/)[0];
  const permKey = SQL_TO_PERM[firstWord];
  if (!permKey) return { allowed: true };

  const allowed = user.permissions?.[permKey] === true;
  if (!allowed) {
    const requiredRole = (firstWord === 'DELETE' || firstWord === 'DROP' || firstWord === 'TRUNCATE' || firstWord === 'ALTER')
      ? 'admin' : 'developer';
    return {
      allowed: false,
      reason: `Your role "${user.role}" does not have permission to run ${firstWord} queries. Required role: ${requiredRole}.`,
      requiredRole,
      sqlCommand: firstWord
    };
  }
  return { allowed: true };
};

const rbacMiddleware = (req, res, next) => {
  req.checkQueryRBAC = (sql) => checkQueryPermission(sql, req.user);
  next();
};

module.exports = { rbacMiddleware, checkQueryPermission };
