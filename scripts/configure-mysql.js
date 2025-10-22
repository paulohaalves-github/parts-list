// scripts/configure-mysql.js
import { createConnection } from 'mysql2/promise';
import { readFileSync, writeFileSync } from 'fs';
import readline from 'readline';

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

function question(prompt) {
  return new Promise((resolve) => {
    rl.question(prompt, resolve);
  });
}

async function configureMySQL() {
  console.log('🔧 Configuração do MySQL\n');
  
  try {
    // Ler arquivo atual
    let envContent = '';
    try {
      envContent = readFileSync('./env.mysql', 'utf8');
    } catch (error) {
      console.log('📄 Arquivo env.mysql não encontrado, criando...');
      envContent = `# Configuração MySQL
MYSQL_HOST=localhost
MYSQL_PORT=3306
MYSQL_USER=root
MYSQL_PASSWORD=
MYSQL_DATABASE=parts_pree

# Configuração MongoDB (para migração)
MONGODB_URI=mongodb+srv://partspree_app:2GqsnAJ8fSRWYp8a@cluster0.k0qs8l7.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0

# Outras configurações
NEXTAUTH_SECRET=seu_secret_aqui
NEXTAUTH_URL=http://localhost:3000
`;
    }
    
    // Coletar informações
    console.log('📝 Vamos configurar as credenciais do MySQL:\n');
    
    const host = await question('Host (padrão: localhost): ') || 'localhost';
    const port = await question('Porta (padrão: 3306): ') || '3306';
    const user = await question('Usuário (padrão: root): ') || 'root';
    const password = await question('Senha do MySQL: ');
    const database = await question('Nome do banco (padrão: parts_pree): ') || 'parts_pree';
    
    console.log('\n🔍 Testando conexão...');
    
    // Testar conexão
    const connection = await createConnection({
      host,
      port: parseInt(port),
      user,
      password,
      multipleStatements: true
    });
    
    console.log('✅ Conexão MySQL bem-sucedida!');
    
    // Criar banco se não existir
    await connection.execute(`CREATE DATABASE IF NOT EXISTS \`${database}\``);
    console.log(`✅ Banco '${database}' criado/verificado`);
    
    await connection.end();
    
    // Atualizar arquivo env.mysql
    const newEnvContent = envContent
      .replace(/MYSQL_HOST=.*/, `MYSQL_HOST=${host}`)
      .replace(/MYSQL_PORT=.*/, `MYSQL_PORT=${port}`)
      .replace(/MYSQL_USER=.*/, `MYSQL_USER=${user}`)
      .replace(/MYSQL_PASSWORD=.*/, `MYSQL_PASSWORD=${password}`)
      .replace(/MYSQL_DATABASE=.*/, `MYSQL_DATABASE=${database}`);
    
    writeFileSync('./env.mysql', newEnvContent);
    console.log('✅ Arquivo env.mysql atualizado');
    
    console.log('\n🎉 Configuração concluída!');
    console.log('💡 Agora você pode executar:');
    console.log('   npm run setup-mysql');
    console.log('   npm run migrate');
    
  } catch (error) {
    console.error('❌ Erro na configuração:', error.message);
    
    if (error.code === 'ECONNREFUSED') {
      console.log('\n💡 Dicas:');
      console.log('   - Verifique se o MySQL está rodando');
      console.log('   - Verifique se a porta está correta');
      console.log('   - Tente iniciar o serviço MySQL');
    } else if (error.code === 'ER_ACCESS_DENIED_ERROR') {
      console.log('\n💡 Dicas:');
      console.log('   - Verifique se o usuário e senha estão corretos');
      console.log('   - Tente resetar a senha do MySQL');
      console.log('   - Verifique se o usuário tem permissões');
    }
  } finally {
    rl.close();
  }
}

configureMySQL()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error('Falha na configuração:', error);
    process.exit(1);
  });













