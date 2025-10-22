// Script para adicionar o campo email à tabela tecnicos
import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Carregar variáveis de ambiente
const envPath = path.join(__dirname, '..', '.env.local');
dotenv.config({ path: envPath });

async function addEmailColumnToTecnicos() {
  let connection;
  
  try {
    console.log('🔧 Conectando ao banco de dados...');
    
    connection = await mysql.createConnection({
      host: process.env.MYSQL_HOST || 'localhost',
      port: process.env.MYSQL_PORT || 3306,
      user: process.env.MYSQL_USER || 'root',
      password: process.env.MYSQL_PASSWORD || '',
      database: process.env.MYSQL_DATABASE || 'parts_pree'
    });

    console.log('✅ Conectado ao banco de dados');

    // Verificar se a coluna email já existe
    const [columns] = await connection.execute(`
      SELECT COLUMN_NAME 
      FROM INFORMATION_SCHEMA.COLUMNS 
      WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'tecnicos' AND COLUMN_NAME = 'email'
    `, [process.env.MYSQL_DATABASE || 'parts_pree']);

    if (columns.length > 0) {
      console.log('ℹ️ Coluna "email" já existe na tabela tecnicos');
    } else {
      console.log('🔧 Adicionando coluna "email" à tabela tecnicos...');
      
      await connection.execute(`
        ALTER TABLE tecnicos 
        ADD COLUMN email VARCHAR(255) AFTER engineer_name
      `);
      
      console.log('✅ Coluna "email" adicionada com sucesso');
    }

    // Verificar a estrutura atual da tabela
    const [tableStructure] = await connection.execute('DESCRIBE tecnicos');
    console.log('📋 Estrutura atual da tabela tecnicos:');
    tableStructure.forEach(col => {
      console.log(`  - ${col.Field}: ${col.Type} ${col.Null === 'YES' ? '(NULL)' : '(NOT NULL)'}`);
    });

  } catch (error) {
    console.error('❌ Erro:', error);
  } finally {
    if (connection) {
      await connection.end();
      console.log('🔌 Conexão encerrada');
    }
  }
}

// Executar o script
addEmailColumnToTecnicos();




