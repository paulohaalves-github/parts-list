// src/app/api/tecnicos/route-mysql.js
import { query } from '@/lib/mysql';
import { NextResponse } from 'next/server';

// GET - Lista técnicos (MySQL)
export async function GET() {
  try {
    const tecnicos = await query(`
      SELECT 
        id as _id,
        nome,
        engineer_code as Engineer,
        engineer_name as EngineerName,
        ativo,
        created_at,
        updated_at
      FROM tecnicos 
      WHERE ativo = 1
      ORDER BY nome
    `);

    return NextResponse.json(tecnicos);
  } catch (erro) {
    console.error('Erro ao buscar técnicos:', erro);
    return NextResponse.json(
      { erro: 'Erro ao buscar técnicos' },
      { status: 500 }
    );
  }
}

// POST - Cria novo técnico (MySQL)
export async function POST(request) {
  try {
    const { nome, engineer_code, engineer_name } = await request.json();

    if (!nome) {
      return NextResponse.json(
        { erro: 'Nome é obrigatório' },
        { status: 400 }
      );
    }

    const [result] = await query(`
      INSERT INTO tecnicos (nome, engineer_code, engineer_name, ativo)
      VALUES (?, ?, ?, 1)
    `, [nome, engineer_code || null, engineer_name || null]);

    return NextResponse.json({
      sucesso: true,
      id: result.insertId,
      message: 'Técnico criado com sucesso'
    });
  } catch (erro) {
    console.error('Erro ao criar técnico:', erro);
    return NextResponse.json(
      { erro: 'Erro ao criar técnico' },
      { status: 500 }
    );
  }
}

// PUT - Atualiza técnico (MySQL)
export async function PUT(request) {
  try {
    const { id, nome, engineer_code, engineer_name, ativo } = await request.json();

    if (!id) {
      return NextResponse.json(
        { erro: 'ID é obrigatório' },
        { status: 400 }
      );
    }

    await query(`
      UPDATE tecnicos 
      SET nome = ?, engineer_code = ?, engineer_name = ?, ativo = ?
      WHERE id = ?
    `, [nome, engineer_code, engineer_name, ativo ? 1 : 0, id]);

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














