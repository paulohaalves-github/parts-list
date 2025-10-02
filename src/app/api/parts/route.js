// src/app/api/parts/route.js
import clientPromise from '@/lib/mongodb';
import { NextResponse } from 'next/server';

// GET - Lista peças com filtros opcionais
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const data = searchParams.get('data');
    const engineerName = searchParams.get('EngineerName');
    const svcOrderNo = searchParams.get('SvcOrderNo');

    const query = {};
    if (data) query['EsScheInfo.LastAppDate'] = data.replaceAll('-', '');
    if (engineerName) query['EsScheInfo.EngineerName'] = engineerName;
    if (svcOrderNo) query.SvcOrderNo = svcOrderNo;

    const client = await clientPromise;
    const db = client.db('partsdb');

    const parts = await db.collection('romaneio').find(query).toArray();
    return NextResponse.json(parts);
  } catch (erro) {
    console.error('Erro ao buscar peças:', erro);
    return NextResponse.json(
      { erro: 'Erro ao buscar peças' },
      { status: 500 }
    );
  }
}

// POST - Insere várias OS evitando duplicidade
export async function POST(request) {
  try {
    const novasPartes = await request.json();

    if (!Array.isArray(novasPartes) || novasPartes.length === 0) {
      return NextResponse.json(
        { erro: 'Nenhuma OS enviada.' },
        { status: 400 }
      );
    }

    const client = await clientPromise;
    const db = client.db('partsdb');

    // Busca SvcOrderNo já existentes
    const svcOrderNos = novasPartes.map(p => p.SvcOrderNo);
    const existentes = await db
      .collection('romaneio')
      .find({ SvcOrderNo: { $in: svcOrderNos } })
      .project({ SvcOrderNo: 1 })
      .toArray();

    const existentesSet = new Set(existentes.map(e => e.SvcOrderNo));

    // Filtra só os novos
    const paraInserir = novasPartes.filter(
      p => !existentesSet.has(p.SvcOrderNo)
    );

    let resultado = { insertedCount: 0 };
    if (paraInserir.length > 0) {
      const insertRes = await db
        .collection('romaneio')
        .insertMany(paraInserir);
      resultado.insertedCount = insertRes.insertedCount;
    }

    return NextResponse.json({
      sucesso: true,
      inseridos: resultado.insertedCount,
      duplicados: novasPartes.length - resultado.insertedCount
    });
  } catch (erro) {
    console.error('Erro ao salvar peças:', erro);
    return NextResponse.json(
      { erro: 'Erro ao salvar peças' },
      { status: 500 }
    );
  }
}
