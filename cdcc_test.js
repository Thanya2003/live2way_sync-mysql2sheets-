const { query, closePool, healthCheck } = require('./db/mysql');

async function run() {
  console.log(await healthCheck());

  const rows = await query(`
    SELECT
      id,
      table_name,
      row_id,
      operation,
      payload,
      version,
      created_at
    FROM change_log
    WHERE processed = FALSE
    ORDER BY created_at ASC
  `);

  if (rows.length === 0) {
    console.log('🟡 No new CDC events');
    return;
  }

  for (const event of rows) {
    console.log('🟢 CDC EVENT');
    console.log({
      table: event.table_name,
      row_id: event.row_id,
      op: event.operation,
      version: event.version,
      payload: event.payload,
      at: event.created_at
    });

    await query(
      'UPDATE change_log SET processed = TRUE WHERE id = ?',
      [event.id]
    );
  }
}

run()
  .catch(err => console.error(err))
  .finally(closePool);
