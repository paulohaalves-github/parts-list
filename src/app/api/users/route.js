// src/app/api/users/route.js
import { query } from '@/lib/mysql.js';
import { NextResponse } from 'next/server';
import { compare, hash } from 'bcryptjs';

// GET - Lista todos os usuários (MySQL)
export async function GET() {
  try {
    const users = await query(`
      SELECT 
        id,
        email,
        role,
        ativo,
        created_at,
        updated_at
      FROM usuarios 
      WHERE ativo = 1
      ORDER BY created_at DESC
    `);

    return NextResponse.json(users);
  } catch (erro) {
    console.error('Erro ao buscar usuários:', erro);
    return NextResponse.json(
      { erro: 'Erro ao buscar usuários' },
      { status: 500 }
    );
  }
}

// POST - Cria um novo usuário (MySQL)
export async function POST(request) {
  try {
    const { email, password, role } = await request.json();

    // Validações
    if (!email || !password || !role) {
      return NextResponse.json(
        { erro: 'Email, senha e role são obrigatórios' },
        { status: 400 }
      );
    }

    // Validar email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return NextResponse.json(
        { erro: 'Email inválido' },
        { status: 400 }
      );
    }

    // Validar role
    const rolesValidos = ['administrativo', 'estoque', 'superadmin'];
    if (!rolesValidos.includes(role)) {
      return NextResponse.json(
        { erro: 'Role inválido. Use: administrativo, estoque ou superadmin' },
        { status: 400 }
      );
    }

    // Verificar se email já existe
    const existingUsers = await query(
      'SELECT id FROM usuarios WHERE email = ? AND ativo = 1',
      [email]
    );
    
    if (existingUsers.length > 0) {
      return NextResponse.json(
        { erro: 'Já existe um usuário com este email' },
        { status: 409 }
      );
    }

    // Hash da senha
    const saltRounds = 12;
    const hashedPassword = await hash(password, saltRounds);

    // Criar usuário
    const [result] = await query(`
      INSERT INTO usuarios (email, senha_hash, role, ativo, created_at, updated_at)
      VALUES (?, ?, ?, 1, NOW(), NOW())
    `, [email, hashedPassword, role]);

    return NextResponse.json({
      sucesso: true,
      id: result.insertId,
      message: 'Usuário criado com sucesso'
    });
  } catch (erro) {
    console.error('Erro ao criar usuário:', erro);
    return NextResponse.json(
      { erro: 'Erro ao criar usuário' },
      { status: 500 }
    );
  }
}
