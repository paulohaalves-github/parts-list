import dotenv from 'dotenv';
import { MongoClient } from 'mongodb';
import { hash } from 'bcryptjs';

// Carrega as variáveis de ambiente
dotenv.config({ path: '../../.env.local' });

// Verifica a URI do MongoDB
if (!process.env.MONGODB_URI) {
  throw new Error('A variável MONGODB_URI não está definida no .env.local');
}

async function createInitialUsers() {
  let client;
  
  try {
    // Conecta ao MongoDB
    client = new MongoClient(process.env.MONGODB_URI, {
      connectTimeoutMS: 5000,
      socketTimeoutMS: 30000,
    });
    
    await client.connect();
    
    // Acessa o banco de dados partsdb
    const db = client.db('partsdb');
    
    // Verifica se a coleção users existe, se não, cria
    const collections = await db.listCollections().toArray();
    const collectionExists = collections.some(col => col.name === 'users');
    
    if (!collectionExists) {
      await db.createCollection('users');
      console.log('✅ Coleção "users" criada em partsdb');
    }

    // Cria usuário administrativo
    await db.collection('users').insertOne({
      email: 'admin@empresa.com',
      password: await hash('senhaadmin123', 12),
      role: 'administrativo',
      createdAt: new Date(),
      updatedAt: new Date()
    });

    // Cria usuário de estoque
    await db.collection('users').insertOne({
      email: 'estoque@empresa.com',
      password: await hash('senhaestoque123', 12),
      role: 'estoque',
      createdAt: new Date(),
      updatedAt: new Date()
    });

    console.log('✅ Usuários criados com sucesso na coleção users do banco partsdb!');
  } catch (error) {
    console.error('❌ Erro ao criar usuários:', error);
  } finally {
    if (client) {
      await client.close();
    }
  }
}

createInitialUsers();