import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

const pool = mysql.createPool({
  host: process.env.DB_HOST ?? '127.0.0.1',
  port: Number(process.env.DB_PORT ?? 13306),
  user: process.env.DB_USER ?? 'appuser',
  password: process.env.DB_PASSWORD ?? 'app_pass',
  database: process.env.DB_NAME ?? 'codemil',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

export default pool;