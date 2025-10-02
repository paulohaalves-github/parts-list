// src/app/api/tecnicos/[id]/route.js
import clientPromise from '@/lib/mongodb';
import { ObjectId } from 'mongodb';
import { NextResponse } from 'next/server';

// Validação do ID
const validateId = (id) => {
  if (!ObjectId.isValid(id)) {
    return NextResponse.json(
      { success: false, error: 'ID do técnico inválido' },
      { status: 400 }
    );
  }
  return null;
};

// PATCH - Atualiza técnico
export async function PATCH(request, { params }) {
  try {
    const { id } = params; // Next.js 13.4+ já faz o await internamente
    
    // Validação
    const idError = validateId(id);
    if (idError) return idError;

    // Obter dados do corpo
    const updateData = await request.json();
    
    if (!updateData || Object.keys(updateData).length === 0) {
      return NextResponse.json(
        { success: false, error: 'Nenhum dado fornecido para atualização' },
        { status: 400 }
      );
    }

    const client = await clientPromise;
    const db = client.db('partsdb');

    // Atualizar no MongoDB
    const result = await db.collection('tecnicos').updateOne(
      { _id: new ObjectId(id) },
      { $set: updateData }
    );

    if (result.matchedCount === 0) {
      return NextResponse.json(
        { success: false, error: 'Técnico não encontrado' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      modifiedCount: result.modifiedCount
    });

  } catch (error) {
    console.error('Erro ao atualizar técnico:', error);
    return NextResponse.json(
      { success: false, error: 'Erro interno no servidor' },
      { status: 500 }
    );
  }
}