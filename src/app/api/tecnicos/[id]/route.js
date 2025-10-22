// src/app/api/tecnicos/[id]/route.js
import { query } from '@/lib/mysql.js';
import { NextResponse } from 'next/server';

// PATCH - Atualiza técnico (MySQL)
export async function PATCH(request, { params }) {
  try {
    const { id } = await params;
    
    // Validação do ID
    if (!id || isNaN(id)) {
      return NextResponse.json(
        { success: false, error: 'ID do técnico inválido' },
        { status: 400 }
      );
    }

    // Obter dados do corpo
    const { nome, engineer_code, engineer_name, email, ativo } = await request.json();
    
    if (!nome && !engineer_code && !engineer_name && !email && ativo === undefined) {
      return NextResponse.json(
        { success: false, error: 'Nenhum dado fornecido para atualização' },
        { status: 400 }
      );
    }

    // Preparar campos para atualização
    const updateFields = [];
    const updateValues = [];

    if (nome !== undefined) {
      updateFields.push('nome = ?');
      updateValues.push(nome);
    }
    if (engineer_code !== undefined) {
      updateFields.push('engineer_code = ?');
      updateValues.push(engineer_code);
    }
    if (engineer_name !== undefined) {
      updateFields.push('engineer_name = ?');
      updateValues.push(engineer_name);
    }
    if (email !== undefined) {
      updateFields.push('email = ?');
      updateValues.push(email);
    }
    if (ativo !== undefined) {
      updateFields.push('ativo = ?');
      updateValues.push(ativo ? 1 : 0);
    }

    updateFields.push('updated_at = NOW()');
    updateValues.push(id);

    // Atualizar no MySQL
    const result = await query(`
      UPDATE tecnicos 
      SET ${updateFields.join(', ')}
      WHERE id = ?
    `, updateValues);

    if (result.affectedRows === 0) {
      return NextResponse.json(
        { success: false, error: 'Técnico não encontrado' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      modifiedCount: result.affectedRows
    });

  } catch (error) {
    console.error('Erro ao atualizar técnico:', error);
    return NextResponse.json(
      { success: false, error: 'Erro interno no servidor' },
      { status: 500 }
    );
  }
}

// GET - Busca técnico por ID (MySQL)
export async function GET(request, { params }) {
  try {
    const { id } = await params;
    
    if (!id || isNaN(id)) {
      return NextResponse.json(
        { success: false, error: 'ID do técnico inválido' },
        { status: 400 }
      );
    }

    const tecnicos = await query(`
      SELECT 
        id as _id,
        nome,
        engineer_code as Engineer,
        engineer_name as EngineerName,
        email,
        ativo,
        created_at,
        updated_at
      FROM tecnicos 
      WHERE id = ? AND ativo = 1
    `, [id]);

    if (tecnicos.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Técnico não encontrado' },
        { status: 404 }
      );
    }

    return NextResponse.json(tecnicos[0]);
  } catch (error) {
    console.error('Erro ao buscar técnico:', error);
    return NextResponse.json(
      { success: false, error: 'Erro interno no servidor' },
      { status: 500 }
    );
  }
}