// src/app/api/auth/[...nextauth]/route.js
//C:\developer\projects\parts-pree\src\app\api\auth\[...nextauth]

import NextAuth from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { connectToDatabase } from "@/lib/db";
import { verifyPassword } from "@/lib/auth";

// Log para debug — vai aparecer no terminal quando rodar o servidor
console.log("Tipo de CredentialsProvider:", typeof CredentialsProvider);

export const authOptions = {
  providers: [
    CredentialsProvider({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email", placeholder: "seu@email.com" },
        password: { label: "Senha", type: "password" },
      },
      async authorize(credentials) {
        try {
          const client = await connectToDatabase();
          const db = client.db("partsdb");

          const user = await db.collection("users").findOne({
            email: credentials.email,
          });

          if (!user) {
            await client.close();
            throw new Error("Nenhum usuário encontrado com este email");
          }

          const isValid = await verifyPassword(
            credentials.password,
            user.password
          );

          if (!isValid) {
            await client.close();
            throw new Error("Senha incorreta");
          }

          await client.close();

          return {
            id: user._id.toString(),
            email: user.email,
            role: user.role,
          };
        } catch (error) {
          console.error("Erro na autenticação:", error);
          return null;
        }
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) token.role = user.role;
      return token;
    },
    async session({ session, token }) {
      if (token?.role) session.user.role = token.role;
      return session;
    },
  },
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60, // 30 dias
  },
  pages: {
    signIn: "/login",
    error: "/login",
  },
  secret: process.env.NEXTAUTH_SECRET,
  debug: process.env.NODE_ENV === "development",
};

const handler = NextAuth(authOptions);
export { handler as GET, handler as POST };
