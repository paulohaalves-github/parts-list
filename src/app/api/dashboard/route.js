// src/app/api/dashboard/route.js
import { NextResponse } from "next/server";
import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

// Carregar variáveis de ambiente
dotenv.config({ path: '.env.local' });

// Configuração do banco
const dbConfig = {
  host: process.env.MYSQL_HOST || 'localhost',
  port: process.env.MYSQL_PORT || 3306,
  user: process.env.MYSQL_USER || 'root',
  password: process.env.MYSQL_PASSWORD || '',
  database: process.env.MYSQL_DATABASE || 'parts_pree',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
};

// Pool de conexões
const pool = mysql.createPool(dbConfig);

// Função para executar queries
async function query(sql, params = []) {
  try {
    const [rows] = await pool.execute(sql, params);
    return rows;
  } catch (error) {
    console.error('Erro na query MySQL:', error);
    throw error;
  }
}

// GET - Retorna dados agregados para o dashboard (MySQL)
export async function GET(request) {
  try {
    console.log('🔍 API Dashboard: Iniciando processamento...');
    
    const { searchParams } = new URL(request.url);
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');
    const statusPecaFilter = searchParams.get('statusPeca');
    const statusFilter = searchParams.get('status');

    console.log('🔍 API Dashboard: Parâmetros recebidos:', { startDate, endDate, statusPecaFilter, statusFilter });

    // Query base para filtrar por data se fornecida
    let dateCondition = '';
    let dateParams = [];
    if (startDate && endDate) {
      dateCondition = `AND DATE(a.last_app_date) >= ? AND DATE(a.last_app_date) <= ?`;
      dateParams = [startDate, endDate];
    }

    // Buscar todas as peças
    console.log('🔍 API Dashboard: Executando query de peças...');
    const parts = await query(`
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
      WHERE a.ativo = 1 ${dateCondition}
      ORDER BY a.created_at DESC
    `, dateParams);
    
    console.log('🔍 API Dashboard: Query de peças executada, resultados:', parts.length);

    // Buscar todos os técnicos
    console.log('🔍 API Dashboard: Executando query de técnicos...');
    const tecnicos = await query(`
      SELECT 
        id,
        nome,
        engineer_code,
        engineer_name,
        ativo
      FROM tecnicos 
      WHERE ativo = 1
    `);
    
    console.log('🔍 API Dashboard: Query de técnicos executada, resultados:', tecnicos.length);

    // Agrupar peças por atendimento
    console.log('🔍 API Dashboard: Agrupando peças por atendimento...');
    const groupedParts = {};
    parts.forEach(part => {
      const atendimentoId = part.id;
      if (!groupedParts[atendimentoId]) {
        groupedParts[atendimentoId] = {
          id: part.id,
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

    const parsedParts = Object.values(groupedParts);
    console.log('🔍 API Dashboard: Peças agrupadas:', parsedParts.length, 'documentos');

    // Processar dados básicos
    console.log('🔍 API Dashboard: Processando dados básicos...');
    
    const reportData = {
      estatisticas: {
        totalPecas: parts.length,
        pecasEntregues: parts.filter(p => p.status === 'entregue').length,
        pecasDevolvidas: parts.filter(p => p.status === 'devolvida').length,
        pecasPendentes: parts.filter(p => p.status === 'pendente').length,
        pecasNovas: parts.filter(p => p.statusPeca === 'NOVA').length,
        pecasUsadas: parts.filter(p => p.statusPeca === 'USADA').length
      },
      tecnicosOrdenados: [],
      statusOrdenados: [],
      codigosPecaOrdenados: [],
      pecasNovasPorTecnico: [],
      pecasNovasPorCodigoPeca: [],
      timelineEntregas: [],
      totalTecnicos: tecnicos.length,
      totalDocumentos: parsedParts.length
    };
    
    console.log('🔍 API Dashboard: Dados processados com sucesso');
    console.log('🔍 API Dashboard: Retornando dados:', {
      estatisticas: reportData.estatisticas,
      totalTecnicos: reportData.totalTecnicos,
      totalDocumentos: reportData.totalDocumentos
    });

    return NextResponse.json(reportData);
    
  } catch (erro) {
    console.error('❌ API Dashboard: Erro ao buscar dados do dashboard:', erro);
    console.error('❌ API Dashboard: Stack trace:', erro.stack);
    return NextResponse.json(
      { erro: 'Erro ao buscar dados do dashboard', details: erro.message },
      { status: 500 }
    );
  }
}

function processarDadosRelatorio(parts, tecnicos, statusPecaFilter = null, statusFilter = null) {
  // Inicializar contadores
  const estatisticas = {
    totalPecas: 0,
    pecasEntregues: 0,
    pecasDevolvidas: 0,
    pecasPendentes: 0,
    pecasNovas: 0,
    pecasUsadas: 0
  };

  const pecasPorTecnico = {};
  const pecasPorStatus = {};
  const pecasPorCodigoPeca = {};
  const pecasNovasPorTecnico = {};
  const pecasNovasPorCodigoPeca = {};
  const timelineEntregas = {};

  // Processar cada documento
  parts.forEach(doc => {
    const tecnico = doc.EngineerName || 'Técnico não especificado';
    const dataEntrega = doc.lastAppDate || '';

    // Inicializar contadores por técnico se não existir
    if (!pecasPorTecnico[tecnico]) {
      pecasPorTecnico[tecnico] = {
        total: 0,
        entregues: 0,
        devolvidas: 0,
        pendentes: 0,
        novas: 0,
        usadas: 0
      };
    }

    if (!pecasNovasPorTecnico[tecnico]) {
      pecasNovasPorTecnico[tecnico] = {};
    }

    // Processar peças do documento
    if (doc.EtPartsInfo && Array.isArray(doc.EtPartsInfo)) {
      doc.EtPartsInfo.forEach(peca => {
        const codigoPeca = peca.PartCode || 'Código não especificado';
        
        estatisticas.totalPecas++;
        pecasPorTecnico[tecnico].total++;

        // Contar por status
        const status = peca.status || 'pendente';
        if (status === 'entregue') {
          estatisticas.pecasEntregues++;
          pecasPorTecnico[tecnico].entregues++;
        } else if (status === 'devolvida') {
          estatisticas.pecasDevolvidas++;
          pecasPorTecnico[tecnico].devolvidas++;
        } else {
          estatisticas.pecasPendentes++;
          pecasPorTecnico[tecnico].pendentes++;
        }

        // Contar por status da peça (nova/usada)
        const statusPeca = peca.statusPeca || 'NOVA';
        if (statusPeca === 'NOVA') {
          estatisticas.pecasNovas++;
          pecasPorTecnico[tecnico].novas++;
        } else {
          estatisticas.pecasUsadas++;
          pecasPorTecnico[tecnico].usadas++;
        }

        // Aplicar filtros para contagem específica
        const incluirPorStatusPeca = !statusPecaFilter || statusPeca === statusPecaFilter;
        const incluirPorStatus = !statusFilter || status === statusFilter;
        const incluirNaContagem = incluirPorStatusPeca && incluirPorStatus;
        
        if (incluirNaContagem) {
          // Contar peças filtradas por código da peça e técnico
          if (!pecasNovasPorTecnico[tecnico][codigoPeca]) {
            pecasNovasPorTecnico[tecnico][codigoPeca] = 0;
          }
          pecasNovasPorTecnico[tecnico][codigoPeca]++;

          // Contar peças filtradas por código da peça geral
          if (!pecasNovasPorCodigoPeca[codigoPeca]) {
            pecasNovasPorCodigoPeca[codigoPeca] = 0;
          }
          pecasNovasPorCodigoPeca[codigoPeca]++;
        }

        // Contar por status geral
        if (!pecasPorStatus[status]) {
          pecasPorStatus[status] = 0;
        }
        pecasPorStatus[status]++;

        // Contar por código da peça
        if (!pecasPorCodigoPeca[codigoPeca]) {
          pecasPorCodigoPeca[codigoPeca] = 0;
        }
        pecasPorCodigoPeca[codigoPeca]++;

        // Timeline de entregas (se tiver data)
        if (dataEntrega && status === 'entregue') {
          const dataFormatada = formatarDataTimeline(dataEntrega);
          if (!timelineEntregas[dataFormatada]) {
            timelineEntregas[dataFormatada] = 0;
          }
          timelineEntregas[dataFormatada]++;
        }
      });
    }
  });

  // Converter objetos em arrays ordenados para facilitar a exibição
  const tecnicosOrdenados = Object.entries(pecasPorTecnico)
    .map(([nome, dados]) => ({ nome, ...dados }))
    .sort((a, b) => b.total - a.total);

  const statusOrdenados = Object.entries(pecasPorStatus)
    .map(([status, quantidade]) => ({ status, quantidade }))
    .sort((a, b) => b.quantidade - a.quantidade);

  const codigosPecaOrdenados = Object.entries(pecasPorCodigoPeca)
    .map(([codigoPeca, quantidade]) => ({ codigoPeca, quantidade }))
    .sort((a, b) => b.quantidade - a.quantidade);

  // Preparar dados de peças novas por técnico e código da peça
  const pecasNovasPorTecnicoFormatado = Object.entries(pecasNovasPorTecnico)
    .map(([tecnico, codigosPeca]) => ({
      tecnico,
      codigosPeca: Object.entries(codigosPeca)
        .map(([codigoPeca, quantidade]) => ({ codigoPeca, quantidade }))
        .sort((a, b) => b.quantidade - a.quantidade)
    }))
    .filter(item => item.codigosPeca.length > 0)
    .sort((a, b) => {
      const totalA = a.codigosPeca.reduce((sum, c) => sum + c.quantidade, 0);
      const totalB = b.codigosPeca.reduce((sum, c) => sum + c.quantidade, 0);
      return totalB - totalA;
    });

  const timelineOrdenada = Object.entries(timelineEntregas)
    .map(([data, quantidade]) => ({ data, quantidade }))
    .sort((a, b) => a.data.localeCompare(b.data));

  return {
    estatisticas,
    tecnicosOrdenados,
    statusOrdenados,
    codigosPecaOrdenados,
    pecasNovasPorTecnico: pecasNovasPorTecnicoFormatado,
    pecasNovasPorCodigoPeca: Object.entries(pecasNovasPorCodigoPeca)
      .map(([codigoPeca, quantidade]) => ({ codigoPeca, quantidade }))
      .sort((a, b) => b.quantidade - a.quantidade),
    timelineEntregas: timelineOrdenada,
    totalTecnicos: tecnicos.length,
    totalDocumentos: parts.length,
    filtroStatusPeca: statusPecaFilter,
    filtroStatus: statusFilter
  };
}

function formatarDataTimeline(dataString) {
  // Se já está no formato YYYY-MM-DD, retorna como está
  if (dataString && dataString.includes('-')) {
    return dataString.split('T')[0]; // Remove a parte do tempo se houver
  }
  
  // Converte data do formato YYYYMMDD para YYYY-MM-DD
  if (dataString && dataString.length === 8) {
    const ano = dataString.substring(0, 4);
    const mes = dataString.substring(4, 6);
    const dia = dataString.substring(6, 8);
    return `${ano}-${mes}-${dia}`;
  }
  
  // Se é um objeto Date, converte para string
  if (dataString instanceof Date) {
    return dataString.toISOString().split('T')[0];
  }
  
  return dataString;
}
