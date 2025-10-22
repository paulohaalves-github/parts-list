// src/app/api/parts/route.js
import { NextResponse } from "next/server";
import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

// Carregar variáveis de ambiente
dotenv.config({ path: '.env.local' });

// GET - Lista peças com filtros opcionais (MySQL)
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const data = searchParams.get('data');
    const engineerName = searchParams.get('EngineerName');
    const svcOrderNo = searchParams.get('SvcOrderNo');

    console.log('🔍 Parâmetros recebidos:', { data, engineerName, svcOrderNo });

    // Construir a query base para atendimentos
    let sqlQuery = `
      SELECT 
        a.id as _id,
        a.svc_order_no as SvcOrderNo,
        a.asc_job_no,
        a.engineer_name as EngineerName,
        a.engineer_code as EngineerCode,
        a.cust_name,
        a.model,
        a.req_date,
        a.schedule_date,
        a.last_app_date,
        a.warranty_type,
        a.svc_product,
        a.status,
        a.created_at
      FROM atendimentos a
    `;

    const conditions = [];
    const params = [];

    // Adicionar condições baseadas nos parâmetros
    if (data) {
      conditions.push(`DATE(a.last_app_date) = ?`);
      params.push(data);
    }

    if (engineerName) {
      conditions.push(`a.engineer_name LIKE ?`);
      params.push(`%${engineerName}%`);
    }

    if (svcOrderNo) {
      conditions.push(`a.svc_order_no = ?`);
      params.push(svcOrderNo);
    }

    // Se não há condições específicas, buscar dados recentes por data de criação
    if (conditions.length === 0) {
      conditions.push(`a.created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)`);
    }

    sqlQuery += ` WHERE ${conditions.join(' AND ')}`;
    sqlQuery += ` ORDER BY a.last_app_date DESC LIMIT 1000`;

    console.log('🔍 SQL Query:', sqlQuery);
    console.log('🔍 Parâmetros:', params);

    // Criar conexão MySQL
    const connection = await mysql.createConnection({
      host: process.env.MYSQL_HOST || 'localhost',
      port: process.env.MYSQL_PORT || 3306,
      user: process.env.MYSQL_USER || 'root',
      password: process.env.MYSQL_PASSWORD || '',
      database: process.env.MYSQL_DATABASE || 'parts_pree'
    });

    const [atendimentos] = await connection.execute(sqlQuery, params);

    // Para cada atendimento, buscar as peças associadas
    const processedResults = [];
    
    for (const atendimento of atendimentos) {
      const pecasQuery = `
        SELECT 
          p.id as peca_id,
          p.part_code as PartCode,
          p.part_desc as PartDesc,
          p.wty_type as WtyType,
          p.status,
          p.statusPeca,
          p.estadoPeca,
          p.cor_linha as corLinha,
          p.quantidade,
          p.atendimento_id
        FROM pecas p
        WHERE p.atendimento_id = ?
      `;
      
      const [pecas] = await connection.execute(pecasQuery, [atendimento._id]);
      
      // Buscar campos extras do romaneio
      const romaneioInfoQuery = `
        SELECT 
          nota_fiscal,
          mdfe,
          os,
          nf_retorno,
          data_saida,
          data_retorno,
          motorista
        FROM romaneio_info
        WHERE atendimento_id = ?
      `;
      
      const [romaneioInfo] = await connection.execute(romaneioInfoQuery, [atendimento._id]);
      const camposExtras = romaneioInfo.length > 0 ? romaneioInfo[0] : {};
      
      processedResults.push({
        ...atendimento,
        EtPartsInfo: pecas,
        EsHeaderInfo: {
          CreateDate: atendimento.created_at,
          LastAppDate: atendimento.last_app_date
        },
        EsScheInfo: {
          EngineerName: atendimento.EngineerName,
          EngineerCode: atendimento.EngineerCode,
          LastAppDate: atendimento.last_app_date
        },
        // Campos extras do romaneio
        notaFiscal: camposExtras.nota_fiscal || '',
        mdfe: camposExtras.mdfe || '',
        os: camposExtras.os || '',
        nfRetorno: camposExtras.nf_retorno || '',
        dataSaida: camposExtras.data_saida || '',
        dataRetorno: camposExtras.data_retorno || '',
        motorista: camposExtras.motorista || ''
      });
    }

    console.log(`📊 Encontrados ${processedResults.length} registros`);
    
    // Fechar conexão
    await connection.end();
    
    return NextResponse.json(processedResults);
  } catch (error) {
    console.error('❌ Erro ao buscar peças:', error);
    return NextResponse.json(
      { error: 'Erro ao buscar peças', details: error.message },
      { status: 500 }
    );
  }
}

// POST - Insere várias OS evitando duplicidade (MySQL)
export async function POST(request) {
  try {
    const novasPartes = await request.json();

    if (!Array.isArray(novasPartes) || novasPartes.length === 0) {
      return NextResponse.json(
        { error: 'Nenhuma OS enviada.' },
        { status: 400 }
      );
    }

    // Criar conexão MySQL
    const connection = await mysql.createConnection({
      host: process.env.MYSQL_HOST || 'localhost',
      port: process.env.MYSQL_PORT || 3306,
      user: process.env.MYSQL_USER || 'root',
      password: process.env.MYSQL_PASSWORD || '',
      database: process.env.MYSQL_DATABASE || 'parts_pree'
    });

    // Busca SvcOrderNo já existentes
    const svcOrderNos = novasPartes.map(p => p.SvcOrderNo);
    const placeholders = svcOrderNos.map(() => '?').join(',');
    const existentesQuery = `SELECT svc_order_no FROM atendimentos WHERE svc_order_no IN (${placeholders})`;
    const [existentes] = await connection.execute(existentesQuery, svcOrderNos);

    const existentesSet = new Set(existentes.map(e => e.svc_order_no));

    // Filtra só os novos e que tenham peças
    const paraInserir = novasPartes.filter(p => {
      const temPecas = p.EtPartsInfo && p.EtPartsInfo.length > 0;
      const naoExiste = !existentesSet.has(p.SvcOrderNo);
      
      if (!temPecas) {
        console.log(`⚠️ Atendimento ${p.SvcOrderNo} será ignorado: não possui peças`);
      }
      
      return naoExiste && temPecas;
    });

    let resultado = { 
      insertedCount: 0, 
      pecasInseridas: 0,
      ignoradosSemPecas: 0,
      duplicados: 0
    };
    
    if (paraInserir.length > 0) {
      // Inserir novos atendimentos
      for (const parte of paraInserir) {
        const insertAtendimentoQuery = `
          INSERT INTO atendimentos (
            svc_order_no, asc_job_no, engineer_name, engineer_code,
            cust_name, model, req_date, schedule_date, last_app_date,
            warranty_type, svc_product, status, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())
        `;
        
        const valoresParaInserir = [
          parte.SvcOrderNo,
          parte.EsHeaderInfo?.AscJobNo || null,
          parte.EsScheInfo?.EngineerName || null,
          parte.EsScheInfo?.EngineerCode || null,
          parte.EsHeaderInfo?.CustName || null,
          parte.EsHeaderInfo?.Model || null,
          parte.EsHeaderInfo?.ReqDate || null,
          parte.EsScheInfo?.ScheduleDate || null,
          parte.EsScheInfo?.LastAppDate || null,
          parte.EsHeaderInfo?.WarrantyType || null,
          parte.EsHeaderInfo?.SvcProduct || null,
          parte.EsHeaderInfo?.Status || null
        ];
        
        const [insertResult] = await connection.execute(insertAtendimentoQuery, valoresParaInserir);
        const atendimentoId = insertResult.insertId;
        
        // Inserir as peças associadas ao atendimento (com deduplicação por PartCode)
        if (parte.EtPartsInfo && parte.EtPartsInfo.length > 0) {
          // Deduplicar por PartCode dentro da mesma SvcOrderNo, somando quantidade
          const dedupMap = new Map();
          for (const p of parte.EtPartsInfo) {
            const rawCode = (p?.PartCode || '').trim();
            if (!rawCode) continue; // ignora peças sem código
            const key = rawCode.toUpperCase();
            if (!dedupMap.has(key)) {
              dedupMap.set(key, {
                PartCode: rawCode,
                PartDesc: p?.PartDesc || null,
                WtyType: p?.WtyType || null,
                corLinha: p?.corLinha || null,
                quantidade: Number(p?.quantidade || 1)
              });
            } else {
              const acumulada = dedupMap.get(key);
              acumulada.quantidade = Number(acumulada.quantidade || 1) + Number(p?.quantidade || 1);
              // Mantém os demais campos da primeira ocorrência
              dedupMap.set(key, acumulada);
            }
          }

          const pecasDeduplicadas = Array.from(dedupMap.values());
          console.log(`🧹 Deduplicadas ${parte.EtPartsInfo.length} -> ${pecasDeduplicadas.length} peças para SvcOrderNo ${parte.SvcOrderNo}`);

          for (const peca of pecasDeduplicadas) {
            const insertPecaQuery = `
              INSERT INTO pecas (
                atendimento_id, part_code, part_desc, wty_type, cor_linha, quantidade
              ) VALUES (?, ?, ?, ?, ?, ?)
            `;

            await connection.execute(insertPecaQuery, [
              atendimentoId,
              peca.PartCode || null,
              peca.PartDesc || null,
              peca.WtyType || null,
              peca.corLinha || null,
              peca.quantidade || 1
            ]);

            resultado.pecasInseridas++;
          }
        }
        
        resultado.insertedCount++;
      }
    }

    // Fechar conexão
    await connection.end();

    // Calcular estatísticas
    const totalEnviados = novasPartes.length;
    const ignoradosSemPecas = novasPartes.filter(p => !p.EtPartsInfo || p.EtPartsInfo.length === 0).length;
    const duplicados = novasPartes.filter(p => existentesSet.has(p.SvcOrderNo)).length;
    
    return NextResponse.json({
      sucesso: true,
      inseridos: resultado.insertedCount,
      pecasInseridas: resultado.pecasInseridas,
      ignoradosSemPecas: ignoradosSemPecas,
      duplicados: duplicados,
      totalEnviados: totalEnviados
    });
  } catch (error) {
    console.error('❌ Erro ao salvar peças:', error);
    return NextResponse.json(
      { error: 'Erro ao salvar peças', details: error.message },
      { status: 500 }
    );
  }
}
