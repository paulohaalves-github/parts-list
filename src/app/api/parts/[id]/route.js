// src/app/api/parts/[id]/route.js
import clientPromise from '@/lib/mongodb';
import { ObjectId } from 'mongodb';
import { NextResponse } from 'next/server';

// PATCH - Atualiza dados de uma OS específica
export async function PATCH(request, { params }) {
  try {
    const { id } = params;
    const body = await request.json();

    if (!id || !ObjectId.isValid(id)) {
      return NextResponse.json(
        { erro: 'ID inválido.' },
        { status: 400 }
      );
    }

    const client = await clientPromise;
    const db = client.db('partsdb');

    const result = await db.collection('romaneio').updateOne(
      { _id: new ObjectId(id) },
      { $set: body }
    );

    return NextResponse.json({
      sucesso: true,
      modifiedCount: result.modifiedCount
    });
  } catch (erro) {
    console.error('Erro ao atualizar item:', erro);
    return NextResponse.json(
      { erro: 'Erro interno ao atualizar' },
      { status: 500 }
    );
  }
}

// DELETE - Remove uma OS específica
export async function DELETE(_request, { params }) {
  try {
    const { id } = params;

    if (!id || !ObjectId.isValid(id)) {
      return NextResponse.json(
        { erro: 'ID inválido.' },
        { status: 400 }
      );
    }

    const client = await clientPromise;
    const db = client.db('partsdb');

    const result = await db.collection('romaneio').deleteOne({
      _id: new ObjectId(id)
    });

    if (result.deletedCount === 0) {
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
