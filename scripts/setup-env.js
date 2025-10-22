// scripts/setup-env.js
import { readFileSync, writeFileSync } from 'fs';

// Configuração interativa simples
const password = process.argv[2];

if (!password) {
  console.log('❌ Uso: node scripts/setup-env.js SUA_SENHA_MYSQL');
  console.log('💡 Exemplo: node scripts/setup-env.js minhasenha123');
  process.exit(1);
}

try {
  // Ler arquivo atual
  let envContent = readFileSync('./env.mysql', 'utf8');
  
  // Atualizar senha
  const newEnvContent = envContent.replace(
    /MYSQL_PASSWORD=.*/,
    `MYSQL_PASSWORD=${password}`
  );
  
  // Salvar arquivo
  writeFileSync('./env.mysql', newEnvContent);
  
  console.log('✅ Arquivo env.mysql atualizado com a senha!');
  console.log('💡 Agora execute: npm run test-connection');
  
} catch (error) {
  console.error('❌ Erro ao atualizar env.mysql:', error.message);
  process.exit(1);
}













