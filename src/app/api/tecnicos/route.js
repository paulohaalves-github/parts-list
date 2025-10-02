// src/app/api/tecnicos/route.js
import clientPromise from '@/lib/mongodb';
import { NextResponse } from 'next/server';

// GET: Retorna todos os técnicos
export async function GET() {
  try {
    const client = await clientPromise;
    const db = client.db('partsdb');

    const tecnicos = await db
      .collection('tecnicos')
      .find({})
      .sort({ nome: 1 }) // ordena por nome
      .toArray();

    return NextResponse.json(tecnicos);
  } catch (erro) {
    console.error('Erro ao buscar técnicos:', erro);
    return NextResponse.json(
      { erro: 'Erro ao buscar técnicos' },
      { status: 500 }
    );
  }
}

// POST: Adiciona um novo técnico
export async function POST(request) {
  try {
    const body = await request.json();

    if (!body.nome || !body.email) {
      return NextResponse.json(
        { erro: 'Nome e e-mail são obrigatórios' },
        { status: 400 }
      );
    }

    const client = await clientPromise;
    const db = client.db('partsdb');

    // Evita duplicidade por e-mail
    const jaExiste = await db
      .collection('tecnicos')
      .findOne({ email: body.email });
    if (jaExiste) {
      return NextResponse.json(
        { erro: 'Já existe um técnico com este e-mail' },
        { status: 409 }
      );
    }

    const result = await db.collection('tecnicos').insertOne({
      nome: body.nome,
      email: body.email,
      criadoEm: new Date(),
    });

    return NextResponse.json({ sucesso: true, id: result.insertedId });
  } catch (erro) {
    console.error('Erro ao adicionar técnico:', erro);
    return NextResponse.json(
      { erro: 'Erro ao adicionar técnico' },
      { status: 500 }
    );
  }
}
