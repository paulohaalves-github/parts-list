// src/app/api/parts/route-mysql.js
import { query } from '@/lib/mysql';
import { NextResponse } from 'next/server';

// GET - Lista peças com filtros opcionais (MySQL)
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const data = searchParams.get('data');
    const engineerName = searchParams.get('EngineerName');
    const svcOrderNo = searchParams.get('SvcOrderNo');

    let whereConditions = [];
    let params = [];

    if (data) {
      // Buscar por data de agendamento ou última aplicação
      whereConditions.push(`(a.schedule_date = ? OR a.last_app_date = ?)`);
      params.push(data, data);
    }
    
    if (engineerName) {
      whereConditions.push('a.engineer_name LIKE ?');
      params.push(`%${engineerName}%`);
    }
    
    if (svcOrderNo) {
      whereConditions.push('a.svc_order_no LIKE ?');
      params.push(`%${svcOrderNo}%`);
    }

    const whereClause = whereConditions.length > 0 
      ? `WHERE ${whereConditions.join(' AND ')}`
      : '';

    const sql = `
      SELECT 
        a.id as _id,
        a.svc_order_no as SvcOrderNo,
        a.asc_job_no as AscJobNo,
        a.engineer_name as EngineerName,
        a.engineer_code as Engineer,
        a.cust_name as CustName,
        a.model as Model,
        a.req_date as ReqDate,
        a.schedule_date as ScheduleDate,
        a.last_app_date as LastAppDate,
        a.warranty_type as WarrantyType,
        a.svc_product as SvcProduct,
        a.status as Status,
        JSON_ARRAYAGG(
          JSON_OBJECT(
            'PartCode', p.part_code,
            'PartDesc', p.part_desc,
            'WtyType', p.wty_type,
            'corLinha', p.cor_linha
          )
        ) as EtPartsInfo,
        JSON_OBJECT(
          'AscJobNo', a.asc_job_no,
          'CreateDate', a.created_at
        ) as EsHeaderInfo,
        JSON_OBJECT(
          'EngineerName', a.engineer_name,
          'Engineer', a.engineer_code,
          'LastAppDate', a.last_app_date
        ) as EsScheInfo,
        JSON_OBJECT(
          'notaFiscal', r.nota_fiscal,
          'mdfe', r.mdfe,
          'os', r.os,
          'nfRetorno', r.nf_retorno,
          'dataSaida', r.data_saida,
          'dataRetorno', r.data_retorno,
          'motorista', r.motorista
        ) as RomaneioInfo
      FROM atendimentos a
      LEFT JOIN pecas p ON a.id = p.atendimento_id
      LEFT JOIN romaneio_info r ON a.id = r.atendimento_id
      ${whereClause}
      GROUP BY a.id, a.svc_order_no, a.asc_job_no, a.engineer_name, 
               a.engineer_code, a.cust_name, a.model, a.req_date, 
               a.schedule_date, a.last_app_date, a.warranty_type, 
               a.svc_product, a.status, r.nota_fiscal, r.mdfe, r.os, 
               r.nf_retorno, r.data_saida, r.data_retorno, r.motorista
      ORDER BY a.schedule_date DESC, a.svc_order_no
    `;

    console.log('🔍 Query MySQL:', sql);
    console.log('📊 Parâmetros:', params);

    const parts = await query(sql, params);
    console.log(`📊 Encontrados ${parts.length} registros`);

    return NextResponse.json(parts);
  } catch (erro) {
    console.error('Erro ao buscar peças:', erro);
    return NextResponse.json(
      { erro: 'Erro ao buscar peças' },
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
        { erro: 'Nenhuma OS enviada.' },
        { status: 400 }
      );
    }

    let inseridos = 0;
    let duplicados = 0;

    for (const item of novasPartes) {
      try {
        // Verificar se já existe
        const existente = await query(
          'SELECT id FROM atendimentos WHERE svc_order_no = ?',
          [item.SvcOrderNo]
        );

        if (existente.length > 0) {
          duplicados++;
          continue;
        }

        // Inserir atendimento
        const [atendimentoResult] = await query(`
          INSERT INTO atendimentos (
            svc_order_no, asc_job_no, engineer_name, engineer_code,
            cust_name, model, req_date, schedule_date, last_app_date,
            warranty_type, svc_product, status
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `, [
          item.SvcOrderNo || '',
          item.AscJobNo || item.EsHeaderInfo?.AscJobNo || '',
          item.EngineerName || item.EsScheInfo?.EngineerName || '',
          item.EsScheInfo?.Engineer || '',
          item.CustName || '',
          item.Model || '',
          item.ReqDate ? new Date(item.ReqDate) : null,
          item.ScheduleDate ? new Date(item.ScheduleDate) : null,
          item.EsScheInfo?.LastAppDate ? new Date(item.EsScheInfo.LastAppDate) : null,
          item.WarrantyType || '',
          item.SvcProduct || '',
          'ST025'
        ]);

        const atendimentoId = atendimentoResult.insertId;

        // Inserir peças
        if (item.EtPartsInfo && Array.isArray(item.EtPartsInfo)) {
          for (const peca of item.EtPartsInfo) {
            await query(`
              INSERT INTO pecas (atendimento_id, part_code, part_desc, wty_type, cor_linha)
              VALUES (?, ?, ?, ?, ?)
            `, [
              atendimentoId,
              peca.PartCode || '',
              peca.PartDesc || '',
              peca.WtyType || '',
              peca.corLinha || null
            ]);
          }
        }

        inseridos++;
      } catch (error) {
        console.error(`Erro ao inserir ${item.SvcOrderNo}:`, error);
        duplicados++;
      }
    }

    return NextResponse.json({
      sucesso: true,
      inseridos,
      duplicados
    });
  } catch (erro) {
    console.error('Erro ao salvar peças:', erro);
    return NextResponse.json(
      { erro: 'Erro ao salvar peças' },
      { status: 500 }
    );
  }
}














