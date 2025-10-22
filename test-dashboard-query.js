import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config({ path: '.env.local' });

async function testDashboardQuery() {
  try {
    console.log('🔧 Testando query do dashboard...');
    
    const connection = await mysql.createConnection({
      host: process.env.MYSQL_HOST || 'localhost',
      port: process.env.MYSQL_PORT || 3306,
      user: process.env.MYSQL_USER || 'root',
      password: process.env.MYSQL_PASSWORD || '',
      database: process.env.MYSQL_DATABASE || 'parts_pree'
    });

    // Testar a query do dashboard
    const [parts] = await connection.execute(`
      SELECT 
        a.id,
        a.svc_order_no as SvcOrderNo,
        a.engineer_name as EngineerName,
        a.engineer_code as EngineerCode,
        a.last_app_date,
        a.created_at,
        p.part_code as PartCode,
        p.part_desc as PartDesc,
        p.wty_type as WtyType,
        p.status,
        p.statusPeca,
        p.estadoPeca
      FROM atendimentos a
      LEFT JOIN pecas p ON a.id = p.atendimento_id
      WHERE a.ativo = 1
      ORDER BY a.created_at DESC
      LIMIT 10
    `);

    console.log('✅ Query executada com sucesso!');
    console.log('📊 Registros encontrados:', parts.length);
    console.log('📋 Primeiros registros:', parts.slice(0, 3));

    // Testar contagem de técnicos
    const [tecnicos] = await connection.execute(`
      SELECT 
        id,
        nome,
        engineer_code,
        engineer_name,
        ativo
      FROM tecnicos 
      WHERE ativo = 1
    `);

    console.log('👥 Técnicos encontrados:', tecnicos.length);

    await connection.end();
    console.log('✅ Teste concluído com sucesso!');
    
  } catch (error) {
    console.error('❌ Erro na query do dashboard:', error.message);
    console.error('Stack:', error.stack);
    process.exit(1);
  }
}

testDashboardQuery();





