import Credentials from 'next-auth/providers/credentials';
import { connectToDatabase } from './db';
import { verifyPassword } from './auth';
import { z } from 'zod';

export const authConfig = {
  providers: [
    Credentials({
      async authorize(credentials) {
        try {
          // Validação dos campos
          const parsedCredentials = z
            .object({
              email: z.string().email(),
              password: z.string().min(6)
            })
            .safeParse(credentials);

          if (!parsedCredentials.success) {
            return null;
          }

          const { email, password } = parsedCredentials.data;

          // Conexão com o banco de dados
          const client = await connectToDatabase();
          const db = client.db('partsdb');

          // Busca o usuário
          const user = await db.collection('users').findOne({ email });

          if (!user) {
            await client.close();
            return null;
          }

          // Verifica a senha
          const isValid = await verifyPassword(password, user.password);

          if (!isValid) {
            await client.close();
            return null;
          }

          await client.close();

          // Retorna o objeto do usuário sem a senha
          return {
            id: user._id.toString(),
            email: user.email,
            role: user.role
          };
        } catch (error) {
          console.error('Authorization error:', error);
          return null;
        }
      }
    })
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.role = user.role;
      }
      return token;
    },
    async session({ session, token }) {
      if (token?.role) {
        session.user.role = token.role;
      }
      return session;
    }
  },
  session: {
    strategy: 'jwt'
  },
  pages: {
    signIn: '/login',
    error: '/login'
  },
  secret: process.env.NEXTAUTH_SECRET,
  debug: process.env.NODE_ENV === 'development'
};