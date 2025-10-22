// lib/mysql.js
import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

// Carregar variáveis de ambiente
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const envPath = path.join(__dirname, '..', '.env.local');
console.log('🔧 Carregando .env.local de:', envPath);
dotenv.config({ path: envPath });

console.log('🔧 Configurações MySQL carregadas:');
console.log('  - MYSQL_HOST:', process.env.MYSQL_HOST);
console.log('  - MYSQL_PORT:', process.env.MYSQL_PORT);
console.log('  - MYSQL_USER:', process.env.MYSQL_USER);
console.log('  - MYSQL_DATABASE:', process.env.MYSQL_DATABASE);
console.log('  - MYSQL_PASSWORD:', process.env.MYSQL_PASSWORD ? '***' : 'NÃO DEFINIDO');

const dbConfig = {
  host: process.env.MYSQL_HOST || 'localhost',
  port: process.env.MYSQL_PORT || 3306,
  user: process.env.MYSQL_USER || 'root',
  password: process.env.MYSQL_PASSWORD || '',
  database: process.env.MYSQL_DATABASE || 'parts_pree',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
};

// Pool de conexões
const pool = mysql.createPool(dbConfig);

// Função para executar queries
export async function query(sql, params = []) {
  try {
    console.log('Executando query MySQL:', sql, 'com parâmetros:', params);
    const [rows] = await pool.execute(sql, params);
    console.log('Query executada com sucesso, resultado:', rows);
    return rows;
  } catch (error) {
    console.error('Erro na query MySQL:', error);
    throw error;
  }
}

// Função para transações
export async function transaction(callback) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const result = await callback(connection);
    await connection.commit();
    return result;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

// Função para testar conexão
export async function testConnection() {
  try {
    
    await query('SELECT 1');
    console.log('✅ Conexão MySQL estabelecida com sucesso');
    return true;
  } catch (error) {
    console.error('❌ Erro ao conectar com MySQL:', error);
    return false;
  }
}

export default pool;


