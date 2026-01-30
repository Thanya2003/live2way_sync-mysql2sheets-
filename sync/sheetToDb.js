const db = require('../db/mysql');
const { resolveConflict } = require('./conflictResolver');

async function sheetToDb(row) {
  const _row_id = row._row_id;
  const sheetVersion = Number(row._version) || 1;

  if (!_row_id) {
    return { action: 'ignored', reason: '_row_id missing' };
  }

  const existing = await db.query(
    'SELECT _version FROM users WHERE _row_id = ?',
    [_row_id]
  );


  if (existing.length === 0) {
    await db.query(
      `INSERT INTO users (name, email, _row_id, _version)
       VALUES (?, ?, ?, ?)`,
      [
        row.name || null,
        row.email || null,
        _row_id,
        sheetVersion
      ]
    );

    return { action: 'inserted' };
  }

  const dbVersion = Number(existing[0]._version) || 0;

  const decision = resolveConflict({
    sheetVersion,
    dbVersion
  });

  if (decision === 'SHEET_WINS') {
    await db.query(
      `UPDATE users
       SET name = ?, email = ?, _version = ?
       WHERE _row_id = ?`,
      [
        row.name || null,
        row.email || null,
        sheetVersion,
        _row_id
      ]
    );

    return { action: 'updated', source: 'sheet' };
  }

  return { action: 'skipped', reason: 'db_version_newer' };
}

module.exports = sheetToDb;
