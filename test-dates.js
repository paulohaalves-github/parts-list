const mysql = require('mysql2/promise');
require('dotenv').config({ path: '.env.local' });

async function testarDados() {
  try {
    const connection = await mysql.createConnection({
      host: process.env.MYSQL_HOST || 'localhost',
      port: process.env.MYSQL_PORT || 3306,
      user: process.env.MYSQL_USER || 'root',
      password: process.env.MYSQL_PASSWORD || '',
      database: process.env.MYSQL_DATABASE || 'parts_pree'
    });

    // Verificar se a tabela romaneio_info existe
    const [tables] = await connection.execute('SHOW TABLES LIKE "romaneio_info"');
    console.log('Tabela romaneio_info existe:', tables.length > 0);

    if (tables.length > 0) {
      // Verificar estrutura da tabela
      const [structure] = await connection.execute('DESCRIBE romaneio_info');
      console.log('Estrutura da tabela romaneio_info:', structure);

      // Verificar dados
      const [data] = await connection.execute('SELECT * FROM romaneio_info LIMIT 3');
      console.log('Dados da tabela romaneio_info:', data);
    } else {
      console.log('Tabela romaneio_info não existe. Verificando tabelas disponíveis...');
      const [allTables] = await connection.execute('SHOW TABLES');
      console.log('Tabelas disponíveis:', allTables);
    }

    await connection.end();
  } catch (error) {
    console.error('Erro:', error.message);
  }
}

testarDados();
