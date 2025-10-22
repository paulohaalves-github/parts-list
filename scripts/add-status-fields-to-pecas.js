// Script para adicionar campos de status à tabela pecas
import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Carregar variáveis de ambiente
const envPath = path.join(__dirname, '..', '.env.local');
dotenv.config({ path: envPath });

async function addStatusFieldsToPecas() {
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

    // Verificar campos existentes
    const [columns] = await connection.execute(`
      SELECT COLUMN_NAME 
      FROM INFORMATION_SCHEMA.COLUMNS 
      WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'pecas'
    `, [process.env.MYSQL_DATABASE || 'parts_pree']);

    const existingColumns = columns.map(col => col.COLUMN_NAME);
    console.log('📋 Colunas existentes na tabela pecas:', existingColumns);

    // Adicionar campos que não existem
    const fieldsToAdd = [
      { name: 'status', definition: 'VARCHAR(50) DEFAULT "pendente"' },
      { name: 'statusPeca', definition: 'VARCHAR(50) DEFAULT "NOVA"' },
      { name: 'estadoPeca', definition: 'VARCHAR(50) DEFAULT "BOA"' }
    ];

    for (const field of fieldsToAdd) {
      if (!existingColumns.includes(field.name)) {
        console.log(`🔧 Adicionando coluna "${field.name}" à tabela pecas...`);
        
        await connection.execute(`
          ALTER TABLE pecas 
          ADD COLUMN ${field.name} ${field.definition}
        `);
        
        console.log(`✅ Coluna "${field.name}" adicionada com sucesso`);
      } else {
        console.log(`ℹ️ Coluna "${field.name}" já existe na tabela pecas`);
      }
    }

    // Adicionar índice para status se não existir
    const [indexes] = await connection.execute(`
      SELECT INDEX_NAME 
      FROM INFORMATION_SCHEMA.STATISTICS 
      WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'pecas' AND INDEX_NAME = 'idx_status'
    `, [process.env.MYSQL_DATABASE || 'parts_pree']);

    if (indexes.length === 0) {
      console.log('🔧 Adicionando índice idx_status...');
      await connection.execute('CREATE INDEX idx_status ON pecas (status)');
      console.log('✅ Índice idx_status adicionado com sucesso');
    } else {
      console.log('ℹ️ Índice idx_status já existe');
    }

    // Verificar a estrutura atual da tabela
    const [tableStructure] = await connection.execute('DESCRIBE pecas');
    console.log('📋 Estrutura atual da tabela pecas:');
    tableStructure.forEach(col => {
      console.log(`  - ${col.Field}: ${col.Type} ${col.Null === 'YES' ? '(NULL)' : '(NOT NULL)'} ${col.Default ? `DEFAULT ${col.Default}` : ''}`);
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
addStatusFieldsToPecas();




