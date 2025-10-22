// scripts/setup-mysql.js
import { createConnection } from 'mysql2/promise';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import dotenv from 'dotenv';

// Carregar variáveis de ambiente
dotenv.config({ path: './.env.local' });

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

async function setupMySQL() {
  let connection;
  
  try {
    console.log('🚀 Configurando banco MySQL...');
    
    // Configuração de conexão (sem database específico para criar o banco)
    const config = {
      host: process.env.MYSQL_HOST || 'localhost',
      port: process.env.MYSQL_PORT || 3306,
      user: process.env.MYSQL_USER || 'root',
      password: process.env.MYSQL_PASSWORD || '',
      multipleStatements: true
    };
    
    console.log('🔌 Conectando ao MySQL...');
    connection = await createConnection(config);
    
    // Criar banco de dados se não existir
    const databaseName = process.env.MYSQL_DATABASE || 'parts_pree';
    console.log(`📊 Criando banco de dados: ${databaseName}`);
    await connection.execute(`CREATE DATABASE IF NOT EXISTS \`${databaseName}\``);
    
    // Reconectar com o banco específico
    await connection.end();
    const dbConfig = {
      host: process.env.MYSQL_HOST || 'localhost',
      port: process.env.MYSQL_PORT || 3306,
      user: process.env.MYSQL_USER || 'root',
      password: process.env.MYSQL_PASSWORD || '',
      database: databaseName,
      multipleStatements: true
    };
    connection = await createConnection(dbConfig);
    
    // Ler e executar schema
    console.log('📄 Lendo arquivo de schema...');
    const schemaPath = join(__dirname, '..', 'database', 'mysql_schema.sql');
    const schema = readFileSync(schemaPath, 'utf8');
    
    console.log('⚙️ Executando schema...');
    
    // Dividir o schema em statements individuais de forma mais inteligente
    const statements = [];
    const lines = schema.split('\n');
    let currentStatement = '';
    
    for (const line of lines) {
      const trimmedLine = line.trim();
      
      // Pular linhas de comentário
      if (trimmedLine.startsWith('--') || trimmedLine === '') {
        continue;
      }
      
      currentStatement += line + '\n';
      
      // Se a linha termina com ;, é o fim de uma statement
      if (trimmedLine.endsWith(';')) {
        statements.push(currentStatement.trim());
        currentStatement = '';
      }
    }
    
    console.log(`📊 Total de statements encontrados: ${statements.length}`);
    
    // Primeiro, executar todas as CREATE TABLE
    console.log('📋 Criando tabelas...');
    console.log(`📊 Total de statements encontrados: ${statements.length}`);
    
    let tableCount = 0;
    for (const statement of statements) {
      if (statement.trim() && statement.toUpperCase().startsWith('CREATE TABLE')) {
        tableCount++;
        console.log(`📋 Executando CREATE TABLE ${tableCount}:`);
        console.log(`   ${statement.substring(0, 100)}...`);
        try {
          await connection.execute(statement + ';');
          const tableName = statement.match(/CREATE TABLE (\w+)/i)?.[1] || 'unknown';
          console.log(`   ✅ Tabela criada: ${tableName}`);
        } catch (error) {
          console.error(`❌ Erro ao criar tabela: ${statement.substring(0, 50)}...`);
          console.error(`❌ Erro detalhado:`, error.message);
          throw error;
        }
      }
    }
    
    console.log(`📊 Total de tabelas processadas: ${tableCount}`);
    
    // Depois, executar INSERT statements
    console.log('📝 Inserindo dados iniciais...');
    for (const statement of statements) {
      if (statement.trim() && statement.toUpperCase().startsWith('INSERT')) {
        try {
          await connection.execute(statement + ';');
          console.log(`   ✅ Dados inseridos`);
        } catch (error) {
          console.error(`❌ Erro ao inserir dados: ${statement.substring(0, 50)}...`);
          throw error;
        }
      }
    }
    
    // Por último, executar CREATE INDEX
    console.log('🔍 Criando índices...');
    for (const statement of statements) {
      if (statement.trim() && statement.toUpperCase().startsWith('CREATE INDEX')) {
        try {
          await connection.execute(statement + ';');
          console.log(`   ✅ Índice criado: ${statement.match(/CREATE INDEX (\w+)/i)?.[1] || 'unknown'}`);
        } catch (error) {
          console.error(`❌ Erro ao criar índice: ${statement.substring(0, 50)}...`);
          // Índices podem falhar se já existirem, vamos continuar
          console.log('   ⚠️ Continuando...');
        }
      }
    }
    
    console.log('✅ Schema MySQL executado com sucesso!');
    
    // Verificar tabelas criadas
    const [tables] = await connection.execute('SHOW TABLES');
    console.log('📋 Tabelas criadas:');
    tables.forEach(table => {
      console.log(`   - ${Object.values(table)[0]}`);
    });
    
    // Verificar estrutura das tabelas principais
    console.log('\n🔍 Verificando estrutura das tabelas:');
    
    const [atendimentos] = await connection.execute('DESCRIBE atendimentos');
    console.log('\n📋 Estrutura da tabela atendimentos:');
    atendimentos.forEach(col => {
      console.log(`   - ${col.Field}: ${col.Type} ${col.Null === 'NO' ? 'NOT NULL' : 'NULL'}`);
    });
    
    const [pecas] = await connection.execute('DESCRIBE pecas');
    console.log('\n⚙️ Estrutura da tabela pecas:');
    pecas.forEach(col => {
      console.log(`   - ${col.Field}: ${col.Type} ${col.Null === 'NO' ? 'NOT NULL' : 'NULL'}`);
    });
    
    console.log('\n🎉 Configuração do MySQL concluída com sucesso!');
    console.log('💡 Agora você pode executar: npm run migrate');
    
  } catch (error) {
    console.error('❌ Erro ao configurar MySQL:', error);
    
    if (error.code === 'ECONNREFUSED') {
      console.log('\n💡 Dicas para resolver:');
      console.log('   1. Verifique se o MySQL está rodando');
      console.log('   2. Verifique as credenciais no arquivo env.mysql');
      console.log('   3. Teste a conexão: mysql -u root -p');
    } else if (error.code === 'ER_ACCESS_DENIED_ERROR') {
      console.log('\n💡 Erro de acesso:');
      console.log('   1. Verifique usuário e senha no env.mysql');
      console.log('   2. Verifique se o usuário tem permissões para criar bancos');
    }
    
    throw error;
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

// Executar sempre
  setupMySQL()
  .then(() => {
    console.log('✅ Setup MySQL concluído com sucesso!');
    process.exit(0);
  })
    .catch((error) => {
    console.error('❌ Falha na configuração:', error);
      process.exit(1);
    });

export default setupMySQL;
