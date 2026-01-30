
const mysql = require('mysql2/promise');
const path = require('path');


require('dotenv').config({
  path: path.resolve(__dirname, '../.env')
});

const requiredEnv = [
  'DB_HOST',
  'DB_PORT',
  'DB_USER',
  'DB_PASSWORD',
  'DB_NAME'
];

for (const key of requiredEnv) {
  if (!process.env[key]) {
    throw new Error(`Missing environment variable: ${key}`);
  }
}

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,

  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,

  enableKeepAlive: true,
  keepAliveInitialDelay: 0,

  timezone: 'Z'
});

async function query(sql, params = []) {
  let connection;
  try {
    connection = await pool.getConnection();
    const [rows] = await connection.execute(sql, params);
    return rows;
  } catch (err) {
    console.error('MySQL Query Error');
    console.error('SQL:', sql);
    console.error('Message:', err.message);
    throw err;
  } finally {
    if (connection) connection.release();
  }
}

async function healthCheck() {
  await query('SELECT 1');
  return 'MySQL connected';
}

async function closePool() {
  await pool.end();
  console.log('MySQL pool closed');
}

module.exports = {
  pool,
  query,
  healthCheck,
  closePool
};
