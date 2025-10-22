// src/app/api/tecnicos/route.js
import { query } from '@/lib/mysql.js';
import { NextResponse } from 'next/server';

// GET - Lista técnicos (MySQL)
export async function GET() {
  try {
    console.log('🔍 Iniciando busca de técnicos...');
    
    const tecnicos = await query(`
      SELECT 
        id as _id,
        nome,
        engineer_code as Engineer,
        engineer_name as EngineerName,
        email,
        cpf,
        ativo,
        created_at,
        updated_at
      FROM tecnicos 
      WHERE ativo = 1
      ORDER BY nome
    `);

    console.log('✅ Técnicos encontrados:', tecnicos.length);
    console.log('📊 Dados dos técnicos:', tecnicos);

    return NextResponse.json(tecnicos);
  } catch (erro) {
    console.error('❌ Erro ao buscar técnicos:', erro);
    console.error('❌ Stack trace:', erro.stack);
    console.error('❌ Error details:', {
      message: erro.message,
      code: erro.code,
      errno: erro.errno,
      sqlState: erro.sqlState
    });
    return NextResponse.json(
      { erro: 'Erro ao buscar técnicos', detalhes: erro.message },
      { status: 500 }
    );
  }
}

// POST - Cria novo técnico (MySQL)
export async function POST(request) {
  try {
    console.log('🔍 Iniciando criação de técnico...');
    
    const body = await request.json();
    console.log('📝 Dados recebidos:', body);
    
    const { nome, engineer_code, engineer_name, email, cpf } = body;

    if (!nome) {
      console.log('❌ Nome é obrigatório');
      return NextResponse.json(
        { erro: 'Nome é obrigatório' },
        { status: 400 }
      );
    }

    console.log('🔧 Executando query de inserção...');
    const result = await query(`
      INSERT INTO tecnicos (nome, engineer_code, engineer_name, email, cpf, ativo)
      VALUES (?, ?, ?, ?, ?, 1)
    `, [nome, engineer_code || null, engineer_name || null, email || null, cpf || null]);

    console.log('✅ Técnico criado com sucesso, ID:', result.insertId);

    return NextResponse.json({
      sucesso: true,
      id: result.insertId,
      message: 'Técnico criado com sucesso'
    });
  } catch (erro) {
    console.error('❌ Erro ao criar técnico:', erro);
    console.error('❌ Stack trace:', erro.stack);
    return NextResponse.json(
      { erro: 'Erro ao criar técnico', detalhes: erro.message },
      { status: 500 }
    );
  }
}

// PUT - Atualiza técnico (MySQL)
export async function PUT(request) {
  try {
    const { id, nome, engineer_code, engineer_name, email, cpf, ativo } = await request.json();

    if (!id) {
      return NextResponse.json(
        { erro: 'ID é obrigatório' },
        { status: 400 }
      );
    }

    await query(`
      UPDATE tecnicos 
      SET nome = ?, engineer_code = ?, engineer_name = ?, email = ?, cpf = ?, ativo = ?
      WHERE id = ?
    `, [nome, engineer_code, engineer_name, email, cpf, ativo ? 1 : 0, id]);

    return NextResponse.json({
      sucesso: true,
      message: 'Técnico atualizado com sucesso'
    });
  } catch (erro) {
    console.error('Erro ao atualizar técnico:', erro);
    return NextResponse.json(
      { erro: 'Erro ao atualizar técnico' },
      { status: 500 }
    );
  }
}

// DELETE - Remove técnico (MySQL)
export async function DELETE(request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json(
        { erro: 'ID é obrigatório' },
        { status: 400 }
      );
    }

    // Soft delete - marcar como inativo
    await query(`
      UPDATE tecnicos 
      SET ativo = 0 
      WHERE id = ?
    `, [id]);

    return NextResponse.json({
      sucesso: true,
      message: 'Técnico removido com sucesso'
    });
  } catch (erro) {
    console.error('Erro ao remover técnico:', erro);
    return NextResponse.json(
      { erro: 'Erro ao remover técnico' },
      { status: 500 }
    );
  }
}
