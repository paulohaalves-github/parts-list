// src/app/api/parts/[id]/route.js
import { query } from '@/lib/mysql.js';
import { NextResponse } from 'next/server';

// PATCH - Atualiza dados de uma OS específica (MySQL)
export async function PATCH(request, { params }) {
  try {
    const { id } = await params;
    const body = await request.json();
    
    console.log('🔧 PATCH /api/parts/[id] - ID:', id, 'Body:', body);
    console.log('🔧 Tipo do ID:', typeof id, 'Valor:', id);
    console.log('🔧 Body.EtPartsInfo existe?', !!body.EtPartsInfo);
    if (body.EtPartsInfo) {
      console.log('🔧 Body.EtPartsInfo:', body.EtPartsInfo);
      console.log('🔧 Body.EtPartsInfo é array?', Array.isArray(body.EtPartsInfo));
      console.log('🔧 Tamanho do array:', body.EtPartsInfo.length);
    }

    if (!id || isNaN(id)) {
      return NextResponse.json(
        { erro: 'ID inválido.' },
        { status: 400 }
      );
    }

    // Preparar campos para atualização
    const updateFields = [];
    const updateValues = [];

    // Campos que podem ser atualizados no atendimento
    if (body.SvcOrderNo !== undefined) {
      console.log('🔧 Atualizando SvcOrderNo:', body.SvcOrderNo);
      updateFields.push('svc_order_no = ?');
      updateValues.push(body.SvcOrderNo);
    }

    if (body.EsScheInfo?.EngineerName !== undefined) {
      console.log('🔧 Atualizando EngineerName:', body.EsScheInfo.EngineerName);
      updateFields.push('engineer_name = ?');
      updateValues.push(body.EsScheInfo.EngineerName);
    }

    if (body.EsScheInfo?.EngineerCode !== undefined) {
      console.log('🔧 Atualizando EngineerCode:', body.EsScheInfo.EngineerCode);
      updateFields.push('engineer_code = ?');
      updateValues.push(body.EsScheInfo.EngineerCode);
    }

    if (body.EsScheInfo?.LastAppDate !== undefined) {
      console.log('🔧 Atualizando LastAppDate:', body.EsScheInfo.LastAppDate);
      updateFields.push('last_app_date = ?');
      updateValues.push(body.EsScheInfo.LastAppDate);
    }

    console.log('🔧 Campos para atualização:', updateFields);
    console.log('🔧 Valores para atualização:', updateValues);
    
    // Verificar se há campos extras para atualizar (estes ficam na tabela romaneio_info)
    const camposExtras = {
      'notaFiscal': 'nota_fiscal',
      'mdfe': 'mdfe',
      'os': 'os',
      'nfRetorno': 'nf_retorno',
      'dataSaida': 'data_saida',
      'dataRetorno': 'data_retorno',
      'motorista': 'motorista'
    };
    
    let camposExtrasParaAtualizar = {};
    Object.entries(camposExtras).forEach(([campoFrontend, campoBanco]) => {
      if (body[campoFrontend] !== undefined) {
        console.log(`🔧 Campo extra ${campoFrontend} (${campoBanco}):`, body[campoFrontend]);
        camposExtrasParaAtualizar[campoBanco] = body[campoFrontend];
      }
    });
    
    console.log('🔧 Verificando campos para atualização:');
    console.log('🔧 updateFields.length:', updateFields.length);
    console.log('🔧 camposExtrasParaAtualizar keys:', Object.keys(camposExtrasParaAtualizar).length);
    console.log('🔧 Body.EtPartsInfo existe?', !!body.EtPartsInfo);
    
    if (updateFields.length === 0 
      && Object.keys(camposExtrasParaAtualizar).length === 0 
      && !body.EtPartsInfo 
      && !body.updatePiece) {
      console.log('⚠️ Nenhum campo válido fornecido para atualização');
      return NextResponse.json(
        { erro: 'Nenhum campo válido fornecido para atualização.' },
        { status: 400 }
      );
    }

    let result = { affectedRows: 0 };
    
    // Atualizar campos da tabela atendimentos se houver
    if (updateFields.length > 0) {
      updateFields.push('updated_at = NOW()');
      updateValues.push(id);

      const sqlQuery = `
        UPDATE atendimentos 
        SET ${updateFields.join(', ')}
        WHERE id = ?
      `;
      
      console.log('🔧 Executando query SQL (atendimentos):', sqlQuery);
      console.log('🔧 Parâmetros da query:', updateValues);
      
      result = await query(sqlQuery, updateValues);
      
      console.log('🔧 Resultado da query (atendimentos):', result);
    }
    
    // Atualizar campos extras na tabela romaneio_info se houver
    if (Object.keys(camposExtrasParaAtualizar).length > 0) {
      console.log('🔧 Atualizando campos extras na tabela romaneio_info:', camposExtrasParaAtualizar);
      
      // Primeiro, verificar se já existe um registro para este atendimento
      const existingRecord = await query(
        'SELECT id FROM romaneio_info WHERE atendimento_id = ?',
        [id]
      );
      
      if (existingRecord.length > 0) {
        // Atualizar registro existente
        const updateFieldsExtras = Object.keys(camposExtrasParaAtualizar).map(campo => `${campo} = ?`).join(', ');
        const updateValuesExtras = Object.values(camposExtrasParaAtualizar);
        updateValuesExtras.push(id);
        
        const sqlQueryExtras = `
          UPDATE romaneio_info 
          SET ${updateFieldsExtras}, updated_at = NOW()
          WHERE atendimento_id = ?
        `;
        
        console.log('🔧 Executando query SQL (romaneio_info - UPDATE):', sqlQueryExtras);
        console.log('🔧 Parâmetros da query:', updateValuesExtras);
        
        const resultExtras = await query(sqlQueryExtras, updateValuesExtras);
        console.log('🔧 Resultado da query (romaneio_info - UPDATE):', resultExtras);
      } else {
        // Inserir novo registro
        const insertFieldsExtras = ['atendimento_id', ...Object.keys(camposExtrasParaAtualizar)].join(', ');
        const insertValuesExtras = [id, ...Object.values(camposExtrasParaAtualizar)];
        const insertPlaceholders = insertValuesExtras.map(() => '?').join(', ');
        
        const sqlQueryExtras = `
          INSERT INTO romaneio_info (${insertFieldsExtras}, created_at, updated_at)
          VALUES (${insertPlaceholders}, NOW(), NOW())
        `;
        
        console.log('🔧 Executando query SQL (romaneio_info - INSERT):', sqlQueryExtras);
        console.log('🔧 Parâmetros da query:', insertValuesExtras);
        
        const resultExtras = await query(sqlQueryExtras, insertValuesExtras);
        console.log('🔧 Resultado da query (romaneio_info - INSERT):', resultExtras);
      }
    }

    // Atualização direta de uma peça específica (rota parcial e mais segura)
    if (body.updatePiece && (body.updatePiece.PartCode || body.updatePiece.PecaId)) {
      const pecaId = body.updatePiece.PecaId ? Number(body.updatePiece.PecaId) : null;
      const partCode = body.updatePiece.PartCode !== undefined ? String(body.updatePiece.PartCode || '').trim() : null;
      const changes = body.updatePiece.changes || {};
      console.log('🔧 updatePiece recebido:', { id, pecaId, partCode, changes, keys: Object.keys(changes) });
      if (!pecaId && !partCode) {
        return NextResponse.json(
          { erro: 'PecaId ou PartCode é obrigatório para atualização da peça.' },
          { status: 400 }
        );
      }

      const allowed = new Map([
        ['status', 'status'],
        ['statusPeca', 'statusPeca'],
        ['estadoPeca', 'estadoPeca'],
        ['corLinha', 'cor_linha']
      ]);

      const setClauses = [];
      const setValues = [];
      for (const [key, value] of Object.entries(changes)) {
        // normalizar chave para aceitar variações comuns e ignorar valores indefinidos
        if (value === undefined) continue;
        const k = String(key);
        const lower = k.toLowerCase();
        const mappedKey = allowed.has(k)
          ? k
          : lower === 'statuspeca'
            ? 'statusPeca'
            : lower === 'estadopeca'
              ? 'estadoPeca'
              : lower === 'corlinha'
                ? 'corLinha'
                : null;
        const col = mappedKey ? allowed.get(mappedKey) : null;
        if (col) {
          setClauses.push(`${col} = ?`);
          setValues.push(value);
        }
      }

      if (setClauses.length === 0) {
        console.warn('⚠️ Nenhum campo válido para atualizar na peça. Changes recebidos:', changes);
        // Tratar como no-op para não quebrar o fluxo do usuário
        return NextResponse.json({ sucesso: true, modifiedCount: 0 });
      }

      let resultUpdate = { affectedRows: 0 };
      if (pecaId) {
        // Atualiza por PK da peça
        setValues.push(id, pecaId);
        const sqlUpdateById = `
          UPDATE pecas
          SET ${setClauses.join(', ')}, updated_at = NOW()
          WHERE atendimento_id = ? AND id = ?
          LIMIT 1
        `;
        resultUpdate = await query(sqlUpdateById, setValues);
      } else {
        // Atualiza por PartCode (normalizado)
        setValues.push(id, partCode);
        const sqlUpdateByCode = `
          UPDATE pecas
          SET ${setClauses.join(', ')}, updated_at = NOW()
          WHERE atendimento_id = ? AND UPPER(TRIM(part_code)) = UPPER(TRIM(?))
          LIMIT 1
        `;
        resultUpdate = await query(sqlUpdateByCode, setValues);

        // Fallback: tentar sem hífens no código
        if (resultUpdate.affectedRows === 0) {
          const fallbackValues = [...setValues.slice(0, -2), id, partCode];
          const sqlUpdateByCodeNoHyphen = `
            UPDATE pecas
            SET ${setClauses.join(', ')}, updated_at = NOW()
            WHERE atendimento_id = ?
              AND UPPER(TRIM(REPLACE(part_code, '-', ''))) = UPPER(TRIM(REPLACE(?, '-', '')))
            LIMIT 1
          `;
          resultUpdate = await query(sqlUpdateByCodeNoHyphen, fallbackValues);
        }
      }
      if (resultUpdate.affectedRows === 0) {
        const detalhe = pecaId ? `id=${pecaId}` : `part_code='${partCode}'`;
        // Diagnóstico: listar part_codes disponíveis para esta OS
        const disponiveis = await query(
          'SELECT id, part_code FROM pecas WHERE atendimento_id = ? LIMIT 50',
          [id]
        );
        return NextResponse.json(
          { erro: `Peça não encontrada para OS ${id} (${detalhe}).`, disponiveis },
          { status: 404 }
        );
      }

      return NextResponse.json({ sucesso: true, modifiedCount: resultUpdate.affectedRows });
    }

    // Se há EtPartsInfo para atualizar, processar as peças (com deduplicação por PartCode)
    if (body.EtPartsInfo && Array.isArray(body.EtPartsInfo)) {
      console.log('🔧 Processando EtPartsInfo:', body.EtPartsInfo);

      // Primeiro, remover peças existentes
      console.log('🔧 Removendo peças existentes para atendimento_id:', id);
      await query('DELETE FROM pecas WHERE atendimento_id = ?', [id]);

      // Deduplicar por PartCode, somando quantidade
      const dedupMap = new Map();
      for (const p of body.EtPartsInfo) {
        const rawCode = (p?.PartCode || '').trim();
        if (!rawCode) continue;
        const key = rawCode.toUpperCase();
        if (!dedupMap.has(key)) {
          dedupMap.set(key, {
            PartCode: rawCode,
            PartDesc: p?.PartDesc || null,
            WtyType: p?.WtyType || null,
            status: p?.status || 'pendente',
            statusPeca: p?.statusPeca || 'NOVA',
            estadoPeca: p?.estadoPeca || 'BOA',
            corLinha: p?.corLinha || p?.cor_linha || null,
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
      console.log(`🧹 Deduplicadas ${body.EtPartsInfo.length} -> ${pecasDeduplicadas.length} peças para atendimento_id ${id}`);

      // Inserir novas peças deduplicadas
      for (let i = 0; i < pecasDeduplicadas.length; i++) {
        const peca = pecasDeduplicadas[i];
        console.log(`🔧 Inserindo peça ${i + 1}/${pecasDeduplicadas.length}:`, peca);

        const insertValues = [
          id,
          peca.PartCode || null,
          peca.PartDesc || null,
          peca.WtyType || null,
          peca.status || 'pendente',
          peca.statusPeca || 'NOVA',
          peca.estadoPeca || 'BOA',
          peca.corLinha || null,
          peca.quantidade || 1
        ];

        await query(`
          INSERT INTO pecas (
            atendimento_id, part_code, part_desc, wty_type, 
            status, statusPeca, estadoPeca, cor_linha, quantidade
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `, insertValues);

        console.log(`✅ Peça ${i + 1} inserida com sucesso`);
      }

      console.log('✅ Todas as peças foram processadas');
    }

    console.log('🔧 Verificando resultado - affectedRows:', result.affectedRows);
    
    // Se não houve atualização na tabela atendimentos e não há campos extras nem EtPartsInfo, retornar erro
    if (result.affectedRows === 0 && Object.keys(camposExtrasParaAtualizar).length === 0 && !body.EtPartsInfo) {
      console.log('⚠️ Nenhuma linha foi afetada pela atualização');
      return NextResponse.json(
        { erro: 'OS não encontrada.' },
        { status: 404 }
      );
    }

    console.log('✅ Atualização realizada com sucesso');
    return NextResponse.json({
      sucesso: true,
      modifiedCount: result.affectedRows
    });
  } catch (erro) {
    console.error('❌ Erro ao atualizar item:', erro);
    console.error('❌ Stack trace:', erro.stack);
    return NextResponse.json(
      { erro: 'Erro interno ao atualizar', detalhes: erro.message },
      { status: 500 }
    );
  }
}

// DELETE - Remove uma OS específica (MySQL)
export async function DELETE(_request, { params }) {
  try {
    const { id } = await params;

    if (!id || isNaN(id)) {
      return NextResponse.json(
        { erro: 'ID inválido.' },
        { status: 400 }
      );
    }

    // Soft delete - marcar como inativo
    const result = await query(`
      UPDATE atendimentos 
      SET ativo = 0, updated_at = NOW()
      WHERE id = ?
    `, [id]);

    if (result.affectedRows === 0) {
      return NextResponse.json(
        { erro: 'OS não encontrada.' },
        { status: 404 }
      );
    }

    return NextResponse.json({ sucesso: true });
  } catch (erro) {
    console.error('Erro ao deletar item:', erro);
    return NextResponse.json(
      { erro: 'Erro interno ao deletar' },
      { status: 500 }
    );
  }
}

// GET - Busca uma OS específica (MySQL)
export async function GET(request, { params }) {
  try {
    const { id } = await params;

    if (!id || isNaN(id)) {
      return NextResponse.json(
        { erro: 'ID inválido.' },
        { status: 400 }
      );
    }

    const atendimentos = await query(`
      SELECT 
        a.id,
        a.svc_order_no as SvcOrderNo,
        a.engineer_name as EngineerName,
        a.engineer_code as EngineerCode,
        a.last_app_date,
        a.created_at,
        a.updated_at,
        a.ativo
      FROM atendimentos a
      WHERE a.id = ? AND a.ativo = 1
    `, [id]);

    if (atendimentos.length === 0) {
      return NextResponse.json(
        { erro: 'OS não encontrada.' },
        { status: 404 }
      );
    }

    const atendimento = atendimentos[0];
    
    // Buscar peças associadas
    const pecas = await query(`
      SELECT 
        p.id as peca_id,
        p.part_code as PartCode,
        p.part_desc as PartDesc,
        p.wty_type as WtyType,
        p.status,
        p.statusPeca,
        p.estadoPeca,
        p.cor_linha as corLinha,
        p.quantidade
      FROM pecas p
      WHERE p.atendimento_id = ?
    `, [atendimento.id]);
    
    // Buscar campos extras do romaneio
    const romaneioInfo = await query(`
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
    `, [atendimento.id]);
    
    const camposExtras = romaneioInfo.length > 0 ? romaneioInfo[0] : {};
    
    // Montar estrutura compatível com o frontend
    const romaneio = {
      _id: atendimento.id,
      SvcOrderNo: atendimento.SvcOrderNo,
      EsScheInfo: {
        EngineerName: atendimento.EngineerName,
        EngineerCode: atendimento.EngineerCode,
        LastAppDate: atendimento.last_app_date
      },
      EsHeaderInfo: {
        LastAppDate: atendimento.last_app_date
      },
      EtPartsInfo: pecas.map(peca => ({
        PartCode: peca.PartCode,
        PartDesc: peca.PartDesc,
        WtyType: peca.WtyType,
        status: peca.status || 'pendente',
        statusPeca: peca.statusPeca || 'NOVA',
        estadoPeca: peca.estadoPeca || 'BOA',
        corLinha: peca.corLinha,
        quantidade: peca.quantidade || 1
      })),
      // Campos extras do romaneio
      notaFiscal: camposExtras.nota_fiscal || '',
      mdfe: camposExtras.mdfe || '',
      os: camposExtras.os || '',
      nfRetorno: camposExtras.nf_retorno || '',
      dataSaida: camposExtras.data_saida || '',
      dataRetorno: camposExtras.data_retorno || '',
      motorista: camposExtras.motorista || '',
      ativo: atendimento.ativo,
      created_at: atendimento.created_at,
      updated_at: atendimento.updated_at
    };

    return NextResponse.json(romaneio);
  } catch (erro) {
    console.error('Erro ao buscar item:', erro);
    return NextResponse.json(
      { erro: 'Erro interno ao buscar' },
      { status: 500 }
    );
  }
}
