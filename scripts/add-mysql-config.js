// scripts/add-mysql-config.js
import { readFileSync, writeFileSync } from 'fs';
import { existsSync } from 'fs';

const password = process.argv[2];

if (!password) {
  console.log('❌ Uso: node scripts/add-mysql-config.js SUA_SENHA_MYSQL');
  console.log('💡 Exemplo: node scripts/add-mysql-config.js minhasenha123');
  process.exit(1);
}

try {
  let envContent = '';
  
  // Tentar ler .env.local primeiro
  if (existsSync('./.env.local')) {
    envContent = readFileSync('./.env.local', 'utf8');
    console.log('📄 Usando arquivo .env.local existente');
  } else if (existsSync('./env.local.example')) {
    envContent = readFileSync('./env.local.example', 'utf8');
    console.log('📄 Usando env.local.example como base');
  } else {
    console.log('📄 Criando arquivo .env.local do zero');
    envContent = `NEXTAUTH_URL=http://localhost:3000
`;
  }
  
  // Adicionar configurações MySQL se não existirem
  const mysqlConfig = `
# Configuração MySQL
MYSQL_HOST=localhost
MYSQL_PORT=3306
MYSQL_USER=root
MYSQL_PASSWORD=${password}
MYSQL_DATABASE=parts_pree
`;

  // Verificar se já tem configuração MySQL
  if (envContent.includes('MYSQL_HOST')) {
    // Atualizar senha existente
    envContent = envContent.replace(
      /MYSQL_PASSWORD=.*/,
      `MYSQL_PASSWORD=${password}`
    );
    console.log('✅ Senha MySQL atualizada');
  } else {
    // Adicionar configuração MySQL
    envContent += mysqlConfig;
    console.log('✅ Configuração MySQL adicionada');
  }
  
  // Salvar arquivo
  writeFileSync('./.env.local', envContent);
  
  console.log('✅ Arquivo .env.local atualizado!');
  console.log('💡 Agora execute: npm run test-connection');
  
} catch (error) {
  console.error('❌ Erro ao atualizar .env.local:', error.message);
  process.exit(1);
}













