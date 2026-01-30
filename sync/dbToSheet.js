const db = require('../db/mysql');
const sheets = require('../sheets/sheetsClient');
const { resolveConflict } = require('./conflictResolver');

const SHEET_RANGE_HEADERS = 'A1:Z1';
const SHEET_RANGE_ROWS = 'A2:Z';

async function dbToSheet() {
  const changes = await db.query(
    'SELECT * FROM change_log WHERE processed = FALSE ORDER BY created_at ASC'
  );

  if (!changes || changes.length === 0) {
  }

  const headerResult = await sheets.getSheetData(SHEET_RANGE_HEADERS);
  if (!headerResult || headerResult.length === 0) {
    console.warn('Sheet has no headers, skipping DB → Sheet sync');
    return;
  }

  const headers = headerResult[0];

  const rows = await sheets.getSheetData(SHEET_RANGE_ROWS) || [];

  for (const change of changes) {
    const { row_id, payload, version, id } = change;

    const rowIdIndex = headers.indexOf('_row_id');
    const versionIndex = headers.indexOf('_version');

    if (rowIdIndex === -1 || versionIndex === -1) {
      console.error('Required columns missing in sheet');
      return;
    }

    const sheetRowIndex = rows.findIndex(
      r => r[rowIdIndex] === row_id
    );

    let sheetVersion = 0;

    if (sheetRowIndex !== -1) {
      sheetVersion = Number(rows[sheetRowIndex][versionIndex]) || 0;
    }

    const decision = resolveConflict({
      dbVersion: version,
      sheetVersion
    });

    if (decision !== 'DB_WINS') {
      await db.query(
        'UPDATE change_log SET processed = TRUE WHERE id = ?',
        [id]
      );
      continue;
    }


const [dbRow] = await db.query(
  'SELECT _row_id, name, email, _version, updated_at FROM users WHERE _row_id = ?',
  [row_id]
);

if (!dbRow) {
  await db.query(
    'UPDATE change_log SET processed = TRUE WHERE id = ?',
    [id]
  );
  continue;
}

const rowObject = {
  _row_id: dbRow._row_id,
  name: dbRow.name,
  email: dbRow.email,
  _version: dbRow._version,
  _last_modified_at: dbRow.updated_at
};

const values = headers.map(h => rowObject[h] ?? '');


    if (sheetRowIndex === -1) {
      await sheets.updateRow(
        `A${rows.length + 2}`,
        values
      );
    } else {
      await sheets.updateRow(
        `A${sheetRowIndex + 2}`,
        values
      );
    }

    await db.query(
      'UPDATE change_log SET processed = TRUE WHERE id = ?',
      [id]
    );
  }
}

module.exports = dbToSheet;
