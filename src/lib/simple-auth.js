import { query } from "./mysql.js";
import { compare } from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";

const secret = new TextEncoder().encode(process.env.NEXTAUTH_SECRET || "fallback-secret-key");
console.log("NEXTAUTH_SECRET configurado:", !!process.env.NEXTAUTH_SECRET);

export async function authenticateUser(email, password) {
  try {
    console.log("authenticateUser: Iniciando autenticação para:", email);
    const users = await query(
      "SELECT id, email, senha_hash, role FROM usuarios WHERE email = ? AND ativo = 1",
      [email]
    );

    console.log("authenticateUser: Usuários encontrados:", users.length);

    if (users.length === 0) {
      console.log("authenticateUser: Nenhum usuário encontrado");
      return null;
    }

    const user = users[0];
    console.log("authenticateUser: Usuário encontrado:", { id: user.id, email: user.email, role: user.role });
    
    const isValid = await compare(password, user.senha_hash);
    console.log("authenticateUser: Senha válida:", isValid);

    if (!isValid) {
      console.log("authenticateUser: Senha inválida");
      return null;
    }

    const result = {
      id: user.id,
      email: user.email,
      role: user.role,
    };
    
    console.log("authenticateUser: Retornando usuário:", result);
    return result;
  } catch (error) {
    console.error("Erro na autenticação:", error);
    return null;
  }
}

export async function createToken(user) {
  console.log("createToken: Criando token para usuário:", user);
  const token = await new SignJWT({ 
    userId: user.id, 
    email: user.email, 
    role: user.role 
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("30d")
    .sign(secret);

  console.log("createToken: Token criado com sucesso");
  return token;
}

export async function verifyToken(token) {
  try {
    console.log("verifyToken: Verificando token");
    const { payload } = await jwtVerify(token, secret);
    console.log("verifyToken: Token válido, payload:", payload);
    return payload;
  } catch (error) {
    console.log("verifyToken: Token inválido:", error.message);
    return null;
  }
}
