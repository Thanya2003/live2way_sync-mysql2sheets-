require('dotenv').config();
const db = require('./db/mysql');

(async () => {
  try {
    console.log('🔌 Checking MySQL connection...');
    const result = await db.healthCheck();
    console.log('SUCCESS:', result);
  } catch (err) {
    console.error('FAILED: Cannot connect to MySQL');
    console.error(err.message);
  } finally {
    process.exit();
  }
})();
