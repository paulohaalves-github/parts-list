// src/app/api/users/[id]/route.js
import { query } from '@/lib/mysql.js';
import { NextResponse } from 'next/server';
import { hash } from 'bcryptjs';

// PUT - Atualiza um usuário específico (MySQL)
export async function PUT(request, { params }) {
  try {
    const { id } = await params;
    const { email, password, role } = await request.json();

    if (!id || isNaN(id)) {
      return NextResponse.json(
        { erro: 'ID inválido' },
        { status: 400 }
      );
    }

    // Preparar dados para atualização
    const updateFields = [];
    const updateValues = [];

    // Se email foi fornecido, validar
    if (email) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
        return NextResponse.json(
          { erro: 'Email inválido' },
          { status: 400 }
        );
      }

      // Verificar se email já existe em outro usuário
      const existingUsers = await query(
        'SELECT id FROM usuarios WHERE email = ? AND id != ? AND ativo = 1',
        [email, id]
      );
      
      if (existingUsers.length > 0) {
        return NextResponse.json(
          { erro: 'Já existe um usuário com este email' },
          { status: 409 }
        );
      }

      updateFields.push('email = ?');
      updateValues.push(email);
    }

    // Se senha foi fornecida, fazer hash
    if (password) {
      if (password.length < 6) {
        return NextResponse.json(
          { erro: 'Senha deve ter pelo menos 6 caracteres' },
          { status: 400 }
        );
      }

      const saltRounds = 12;
      const hashedPassword = await hash(password, saltRounds);
      updateFields.push('senha_hash = ?');
      updateValues.push(hashedPassword);
    }

    // Se role foi fornecido, validar
    if (role) {
      const rolesValidos = ['administrativo', 'estoque', 'superadmin'];
      if (!rolesValidos.includes(role)) {
        return NextResponse.json(
          { erro: 'Role inválido. Use: administrativo, estoque ou superadmin' },
          { status: 400 }
        );
      }
      updateFields.push('role = ?');
      updateValues.push(role);
    }

    if (updateFields.length === 0) {
      return NextResponse.json(
        { erro: 'Nenhum campo fornecido para atualização' },
        { status: 400 }
      );
    }

    updateFields.push('updated_at = NOW()');
    updateValues.push(id);

    const result = await query(`
      UPDATE usuarios 
      SET ${updateFields.join(', ')}
      WHERE id = ?
    `, updateValues);

    if (result.affectedRows === 0) {
      return NextResponse.json(
        { erro: 'Usuário não encontrado' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      sucesso: true,
      message: 'Usuário atualizado com sucesso'
    });
  } catch (erro) {
    console.error('Erro ao atualizar usuário:', erro);
    return NextResponse.json(
      { erro: 'Erro ao atualizar usuário' },
      { status: 500 }
    );
  }
}

// DELETE - Remove um usuário específico (MySQL)
export async function DELETE(request, { params }) {
  try {
    const { id } = await params;

    if (!id || isNaN(id)) {
      return NextResponse.json(
        { erro: 'ID inválido' },
        { status: 400 }
      );
    }

    // Soft delete - marcar como inativo
    const result = await query(`
      UPDATE usuarios 
      SET ativo = 0, updated_at = NOW()
      WHERE id = ?
    `, [id]);

    if (result.affectedRows === 0) {
      return NextResponse.json(
        { erro: 'Usuário não encontrado' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      sucesso: true,
      message: 'Usuário removido com sucesso'
    });
  } catch (erro) {
    console.error('Erro ao deletar usuário:', erro);
    return NextResponse.json(
      { erro: 'Erro ao deletar usuário' },
      { status: 500 }
    );
  }
}

// GET - Busca um usuário específico (MySQL)
export async function GET(request, { params }) {
  try {
    const { id } = await params;

    if (!id || isNaN(id)) {
      return NextResponse.json(
        { erro: 'ID inválido' },
        { status: 400 }
      );
    }

    const users = await query(`
      SELECT 
        id,
        email,
        role,
        ativo,
        created_at,
        updated_at
      FROM usuarios 
      WHERE id = ? AND ativo = 1
    `, [id]);

    if (users.length === 0) {
      return NextResponse.json(
        { erro: 'Usuário não encontrado' },
        { status: 404 }
      );
    }

    return NextResponse.json(users[0]);
  } catch (erro) {
    console.error('Erro ao buscar usuário:', erro);
    return NextResponse.json(
      { erro: 'Erro ao buscar usuário' },
      { status: 500 }
    );
  }
}
