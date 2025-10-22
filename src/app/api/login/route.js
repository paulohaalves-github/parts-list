import { NextResponse } from "next/server";
import { authenticateUser, createToken } from "@/lib/simple-auth";
import { cookies } from "next/headers";

export async function POST(request) {
  try {
    console.log("POST /api/login - Iniciando login");
    const { email, password } = await request.json();
    
    console.log("Email recebido:", email);

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email e senha são obrigatórios" },
        { status: 400 }
      );
    }

    const user = await authenticateUser(email, password);
    console.log("Usuário autenticado:", user);

    if (!user) {
      return NextResponse.json(
        { error: "Credenciais inválidas" },
        { status: 401 }
      );
    }

    const token = await createToken(user);
    console.log("Token criado:", !!token);

    // Definir cookie
    const cookieStore = await cookies();
    cookieStore.set("auth-token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 30 * 24 * 60 * 60, // 30 dias
    });

    const responseUser = {
      id: user.id,
      email: user.email,
      role: user.role,
    };
    
    console.log("Usuário retornado no login:", responseUser);

    return NextResponse.json({
      success: true,
      user: responseUser,
    });
  } catch (error) {
    console.error("Erro no login:", error);
    return NextResponse.json(
      { error: "Erro interno do servidor" },
      { status: 500 }
    );
  }
}

