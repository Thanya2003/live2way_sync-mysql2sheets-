

function resolveConflict({ sheetVersion = 0, dbVersion = 0 }) {
  if (sheetVersion > dbVersion) {
    return 'SHEET_WINS';
  }

  if (dbVersion > sheetVersion) {
    return 'DB_WINS';
  }


  return 'DB_WINS';
}

module.exports = {
  resolveConflict
};
