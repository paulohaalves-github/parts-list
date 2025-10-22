import { NextResponse } from "next/server";
import { verifyToken } from "@/lib/simple-auth";
import { cookies } from "next/headers";

export async function GET() {
  try {
    console.log("GET /api/auth/me - Iniciando verificação");
    const cookieStore = await cookies();
    const token = cookieStore.get("auth-token");
    
    console.log("Token encontrado:", !!token);

    if (!token) {
      console.log("Token não encontrado");
      return NextResponse.json(
        { error: "Token não encontrado" },
        { status: 401 }
      );
    }

    const payload = await verifyToken(token.value);
    console.log("Payload verificado:", payload);

    if (!payload) {
      console.log("Token inválido");
      return NextResponse.json(
        { error: "Token inválido" },
        { status: 401 }
      );
    }

    const user = {
      id: payload.userId,
      email: payload.email,
      role: payload.role,
    };
    
    console.log("Usuário retornado:", user);

    return NextResponse.json({ user });
  } catch (error) {
    console.error("Erro na verificação:", error);
    return NextResponse.json(
      { error: "Erro interno do servidor" },
      { status: 500 }
    );
  }
}