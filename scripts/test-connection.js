// scripts/test-connection.js
import { testConnection } from '../lib/mysql.js';
import dotenv from 'dotenv';

// Carregar variáveis de ambiente
dotenv.config({ path: './.env.local' });

async function testConnections() {
  console.log('🔍 Testando conexões...\n');
  
  
  // Testar MySQL
  console.log('📊 Testando conexão MySQL...');
  const mysqlOk = await testConnection();
  
  if (mysqlOk) {
    console.log('✅ MySQL: Conexão OK\n');
  } else {
    console.log('❌ MySQL: Falha na conexão\n');
    console.log('💡 Verifique:');
    console.log('   - Se o MySQL está rodando');
    console.log('   - Credenciais no arquivo env.mysql');
    console.log('   - Se o banco parts_pree existe');
  }
  
  // Testar MongoDB
  console.log('🍃 Testando conexão MongoDB...');
  try {
    const { MongoClient } = await import('mongodb');
    const client = new MongoClient(process.env.MONGODB_URI);
    await client.connect();
    await client.db().admin().ping();
    console.log('✅ MongoDB: Conexão OK\n');
    await client.close();
  } catch (error) {
    console.log('❌ MongoDB: Falha na conexão');
    console.log('💡 Verifique a string de conexão no env.mysql\n');
  }
  
  console.log('🏁 Teste de conexões concluído!');
}

testConnections()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error('Erro no teste:', error);
    process.exit(1);
  });
