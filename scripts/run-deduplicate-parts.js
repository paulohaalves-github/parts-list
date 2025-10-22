// scripts/run-deduplicate-parts.js
import fs from 'fs'
import path from 'path'
import mysql from 'mysql2/promise'
import dotenv from 'dotenv'

dotenv.config({ path: './.env.local' })

async function main() {
  const sqlPath = path.resolve('scripts', 'deduplicate-parts.sql')
  if (!fs.existsSync(sqlPath)) {
    console.error('Arquivo SQL não encontrado em scripts/deduplicate-parts.sql')
    process.exit(1)
  }

  const sql = fs.readFileSync(sqlPath, 'utf8')

  const connection = await mysql.createConnection({
    host: process.env.MYSQL_HOST || 'localhost',
    port: process.env.MYSQL_PORT || 3306,
    user: process.env.MYSQL_USER || 'root',
    password: process.env.MYSQL_PASSWORD || '',
    database: process.env.MYSQL_DATABASE || 'parts_pree',
    multipleStatements: true
  })

  console.log('🚀 Executando deduplicação de peças...')
  try {
    await connection.query(sql)
    console.log('✅ Deduplicação concluída e constraint criada (se ainda não existia).')
  } catch (err) {
    console.error('❌ Erro ao executar SQL:', err.message)
    console.error('Dica: se a UNIQUE já existir, você pode comentar a seção do ALTER TABLE no SQL.')
    process.exitCode = 1
  } finally {
    await connection.end()
  }
}

main()



