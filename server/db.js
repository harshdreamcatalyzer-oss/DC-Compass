import mysql from 'mysql2/promise'

if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is required to start the school data API.')

const databaseUrl = new URL(process.env.DATABASE_URL)
if (!['mysql:', 'mariadb:'].includes(databaseUrl.protocol)) {
  throw new Error('DATABASE_URL must use the mysql:// or mariadb:// scheme.')
}

const database = decodeURIComponent(databaseUrl.pathname.slice(1))
if (!database) throw new Error('DATABASE_URL must include a database name.')

export const pool = mysql.createPool({
  host: databaseUrl.hostname.replace(/^\[|\]$/g, ''),
  port: Number(databaseUrl.port || 3306),
  user: decodeURIComponent(databaseUrl.username),
  password: decodeURIComponent(databaseUrl.password),
  database,
  ssl: process.env.MYSQL_SSL === 'require' ? { rejectUnauthorized: true } : undefined,
  waitForConnections: true,
  connectionLimit: 5,
  enableKeepAlive: true,
  connectTimeout: 5_000,
})

export async function query(sql, params = []) {
  const [rows] = await pool.execute(sql, params)
  return rows
}
