import { query } from '@/lib/mysql.js';
import { NextResponse } from 'next/server';

export async function GET() {
  try {
    console.log('🧪 Testando conexão MySQL...');
    
    // Teste simples de conexão
    const result = await query('SELECT 1 as test');
    console.log('✅ Conexão MySQL OK:', result);
    
    // Teste de listagem de tabelas
    const tables = await query('SHOW TABLES');
    console.log('📋 Tabelas disponíveis:', tables);
    
    // Teste de contagem de técnicos
    const count = await query('SELECT COUNT(*) as total FROM tecnicos');
    console.log('👥 Total de técnicos:', count);
    
    return NextResponse.json({
      success: true,
      connection: result,
      tables: tables,
      tecnicosCount: count
    });
  } catch (error) {
    console.error('❌ Erro no teste MySQL:', error);
    return NextResponse.json(
      { 
        success: false, 
        error: error.message,
        stack: error.stack
      },
      { status: 500 }
    );
  }
}







