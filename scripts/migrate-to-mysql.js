// scripts/migrate-to-mysql.js
import { MongoClient } from 'mongodb';
import { query, transaction } from '../lib/mysql.js';
import dotenv from 'dotenv';

// Carregar variáveis de ambiente
dotenv.config({ path: './.env.local' });

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/partsdb';
const MYSQL_DB = process.env.MYSQL_DATABASE || 'parts_pree';

// Função para validar e converter datas
function parseDate(dateValue) {
  if (!dateValue) return null;
  
  try {
    const date = new Date(dateValue);
    // Verificar se a data é válida
    if (isNaN(date.getTime()) || date.getFullYear() < 1900) {
      return null;
    }
    return date;
  } catch (error) {
    return null;
  }
}

async function migrateData() {
  let mongoClient;
  
  try {
    console.log('🚀 Iniciando migração MongoDB → MySQL...');
    
    // Conectar ao MongoDB
    mongoClient = new MongoClient(MONGODB_URI);
    await mongoClient.connect();
    const mongoDb = mongoClient.db('partsdb');
    const romaneioCollection = mongoDb.collection('romaneio');
    const tecnicosCollection = mongoDb.collection('tecnicos');
    
    console.log('📊 Coletando dados do MongoDB...');
    
    // 1. Migrar técnicos
    console.log('👥 Migrando técnicos...');
    const tecnicos = await tecnicosCollection.find({}).toArray();
    for (const tecnico of tecnicos) {
      await query(`
        INSERT INTO tecnicos (nome, engineer_code, engineer_name, ativo)
        VALUES (?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE
        nome = VALUES(nome),
        engineer_code = VALUES(engineer_code),
        engineer_name = VALUES(engineer_name)
      `, [
        tecnico.nome || tecnico.EngineerName || '',
        tecnico.Engineer || '',
        tecnico.EngineerName || '',
        true
      ]);
    }
    console.log(`✅ ${tecnicos.length} técnicos migrados`);
    
    // 2. Migrar atendimentos e peças
    console.log('📋 Migrando atendimentos e peças...');
    const romaneioData = await romaneioCollection.find({}).toArray();
    
    let atendimentosMigrados = 0;
    let pecasMigradas = 0;
    
    for (const item of romaneioData) {
      await transaction(async (connection) => {
        // Inserir atendimento
        const [atendimentoResult] = await connection.execute(`
          INSERT INTO atendimentos (
            svc_order_no, asc_job_no, engineer_name, engineer_code,
            cust_name, model, req_date, schedule_date, last_app_date,
            warranty_type, svc_product, status
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          ON DUPLICATE KEY UPDATE
          asc_job_no = VALUES(asc_job_no),
          engineer_name = VALUES(engineer_name),
          engineer_code = VALUES(engineer_code),
          cust_name = VALUES(cust_name),
          model = VALUES(model),
          req_date = VALUES(req_date),
          schedule_date = VALUES(schedule_date),
          last_app_date = VALUES(last_app_date),
          warranty_type = VALUES(warranty_type),
          svc_product = VALUES(svc_product),
          status = VALUES(status)
        `, [
          item.SvcOrderNo || '',
          item.AscJobNo || item.EsHeaderInfo?.AscJobNo || '',
          item.EngineerName || item.EsScheInfo?.EngineerName || '',
          item.EsScheInfo?.Engineer || '',
          item.CustName || '',
          item.Model || '',
          parseDate(item.ReqDate),
          parseDate(item.ScheduleDate),
          parseDate(item.EsScheInfo?.LastAppDate),
          item.WarrantyType || '',
          item.SvcProduct || '',
          'ST025'
        ]);
        
        const atendimentoId = atendimentoResult.insertId || 
          (await connection.execute('SELECT id FROM atendimentos WHERE svc_order_no = ?', [item.SvcOrderNo]))[0][0].id;
        
        // Inserir peças
        if (item.EtPartsInfo && Array.isArray(item.EtPartsInfo)) {
          for (const peca of item.EtPartsInfo) {
            await connection.execute(`
              INSERT INTO pecas (atendimento_id, part_code, part_desc, wty_type, cor_linha)
              VALUES (?, ?, ?, ?, ?)
              ON DUPLICATE KEY UPDATE
              part_desc = VALUES(part_desc),
              wty_type = VALUES(wty_type),
              cor_linha = VALUES(cor_linha)
            `, [
              atendimentoId,
              peca.PartCode || '',
              peca.PartDesc || '',
              peca.WtyType || '',
              peca.corLinha || null
            ]);
            pecasMigradas++;
          }
        }
        
        // Inserir informações do romaneio se existirem
        if (item.notaFiscal || item.mdfe || item.os || item.nfRetorno || 
            item.dataSaida || item.dataRetorno || item.motorista) {
          await connection.execute(`
            INSERT INTO romaneio_info (
              atendimento_id, nota_fiscal, mdfe, os, nf_retorno,
              data_saida, data_retorno, motorista
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            ON DUPLICATE KEY UPDATE
            nota_fiscal = VALUES(nota_fiscal),
            mdfe = VALUES(mdfe),
            os = VALUES(os),
            nf_retorno = VALUES(nf_retorno),
            data_saida = VALUES(data_saida),
            data_retorno = VALUES(data_retorno),
            motorista = VALUES(motorista)
          `, [
            atendimentoId,
            item.notaFiscal || null,
            item.mdfe || null,
            item.os || null,
            item.nfRetorno || null,
            item.dataSaida ? new Date(item.dataSaida) : null,
            item.dataRetorno ? new Date(item.dataRetorno) : null,
            item.motorista || null
          ]);
        }
        
        atendimentosMigrados++;
      });
    }
    
    console.log(`✅ ${atendimentosMigrados} atendimentos migrados`);
    console.log(`✅ ${pecasMigradas} peças migradas`);
    
    // 3. Verificar integridade
    console.log('🔍 Verificando integridade dos dados...');
    const totalAtendimentos = await query('SELECT COUNT(*) as total FROM atendimentos');
    const totalPecas = await query('SELECT COUNT(*) as total FROM pecas');
    const totalTecnicos = await query('SELECT COUNT(*) as total FROM tecnicos');
    
    console.log(`📊 Resumo da migração:`);
    console.log(`   - Atendimentos: ${totalAtendimentos[0].total}`);
    console.log(`   - Peças: ${totalPecas[0].total}`);
    console.log(`   - Técnicos: ${totalTecnicos[0].total}`);
    
    console.log('🎉 Migração concluída com sucesso!');
    
  } catch (error) {
    console.error('❌ Erro durante a migração:', error);
    throw error;
  } finally {
    if (mongoClient) {
      await mongoClient.close();
    }
  }
}

// Executar migração
migrateData()
  .then(() => {
    console.log('✅ Migração concluída com sucesso!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('❌ Falha na migração:', error);
    process.exit(1);
  });

export default migrateData;

