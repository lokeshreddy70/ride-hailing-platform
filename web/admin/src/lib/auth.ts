import type { NextAuthOptions } from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';

const adminEmail = process.env.NEXTAUTH_ADMIN_EMAIL ?? 'admin@pushpaka.com';
const adminPassword = process.env.NEXTAUTH_ADMIN_PASSWORD ?? 'Pushpaka123!';

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: 'Admin Credentials',
      credentials: {
        email: { label: 'Email', type: 'email', placeholder: 'admin@pushpaka.com' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          return null;
        }

        const email = credentials.email.toLowerCase();
        const password = credentials.password;

        if (email === adminEmail && password === adminPassword) {
          return {
            id: 'admin',
            name: 'PUSHAPKA Admin',
            email: adminEmail,
          };
        }

        return null;
      },
    }),
  ],
  session: {
    strategy: 'jwt',
    maxAge: 90 * 24 * 60 * 60,
  },
  secret: process.env.NEXTAUTH_SECRET ?? 'pushpaka-default-secret',
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        return { ...token, user };
      }
      return token;
    },
    async session({ session, token }) {
      if (token.user) {
        return { ...session, user: token.user as any };
      }
      return session;
    },
  },
};
