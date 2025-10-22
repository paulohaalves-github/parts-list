// src/app/api/debug-parts/route.js
import { query } from '@/lib/mysql.js';
import { NextResponse } from 'next/server';

// GET - Debug endpoint para buscar peças específicas (MySQL)
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const partCode = searchParams.get('partCode');
    const svcOrderNo = searchParams.get('svcOrderNo');

    let whereConditions = ['ativo = 1'];
    let queryParams = [];

    if (partCode) {
      whereConditions.push('JSON_SEARCH(EtPartsInfo, "one", ?) IS NOT NULL');
      queryParams.push(partCode);
    }
    if (svcOrderNo) {
      whereConditions.push('SvcOrderNo = ?');
      queryParams.push(svcOrderNo);
    }

    console.log('🔍 Debug query:', { partCode, svcOrderNo });

    const parts = await query(`
      SELECT 
        a.id as _id,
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
      WHERE a.ativo = 1 ${partCode ? 'AND p.part_code LIKE ?' : ''} ${svcOrderNo ? 'AND a.svc_order_no = ?' : ''}
      ORDER BY a.created_at DESC
    `, queryParams);
    
    // Agrupar peças por atendimento
    const groupedParts = {};
    parts.forEach(part => {
      const atendimentoId = part._id;
      if (!groupedParts[atendimentoId]) {
        groupedParts[atendimentoId] = {
          _id: part._id,
          SvcOrderNo: part.SvcOrderNo,
          EngineerName: part.EngineerName,
          EngineerCode: part.EngineerCode,
          lastAppDate: part.last_app_date,
          createdAt: part.created_at,
          EtPartsInfo: []
        };
      }
      
      if (part.PartCode) {
        groupedParts[atendimentoId].EtPartsInfo.push({
          PartCode: part.PartCode,
          PartDesc: part.PartDesc,
          WtyType: part.WtyType,
          status: part.status || 'pendente',
          statusPeca: part.statusPeca || 'NOVA',
          estadoPeca: part.estadoPeca || 'BOA'
        });
      }
    });

    const debugInfo = Object.values(groupedParts);

    return NextResponse.json({
      total: debugInfo.length,
      parts: debugInfo
    });
  } catch (erro) {
    console.error('Erro no debug:', erro);
    return NextResponse.json(
      { erro: 'Erro no debug' },
      { status: 500 }
    );
  }
}








