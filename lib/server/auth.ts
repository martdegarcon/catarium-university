import { allowed, validSession, clearFailures } from "./access";
import type { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { compare } from "bcryptjs";
import { db } from "./db";

// bcryptjs yields between chunks. Running a whole class in parallel in one
// event loop starves PostgreSQL socket callbacks for seconds at a time.
// Queue only the CPU step, without holding a database connection.
let passwordTail = Promise.resolve();
let pendingPasswords = 0;
async function verifyPassword(password: string, hash: string) {
  if (pendingPasswords >= 256) throw new Error("Login queue full");
  pendingPasswords++;
  const result = passwordTail.then(() => compare(password, hash));
  passwordTail = result.then(
    () => undefined,
    () => undefined,
  );
  try {
    return await result;
  } finally {
    pendingPasswords--;
  }
}

export const authOptions: NextAuthOptions = {
  jwt: { decode: validSession },
  providers: [
    CredentialsProvider({
      name: "credentials",
      credentials: {
        login: { label: "Login", type: "text" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        try {
          if (!credentials?.login || !credentials.password) return null;
          if (
            credentials.login.length > 20 ||
            Buffer.byteLength(credentials.password) > 72 ||
            !(await allowed("login", credentials.login, 20))
          )
            return null;
          const {
            rows: [user],
          } = await db().query(
            "SELECT id,login,email,language,role,password_hash,session_version FROM users WHERE login=$1 AND NOT blocked",
            [credentials.login],
          );
          if (!user) return null;

          // Проверяем пароль
          const isPasswordValid = await verifyPassword(
            credentials.password,
            user.password_hash,
          );

          if (!isPasswordValid) {
            return null;
          }

          await clearFailures(user.login);
          return {
            id: user.id,
            version: user.session_version,
            login: user.login,
            email: user.email,
            language: user.language,
            role: user.role,
          };
        } catch {
          console.error("Не удалось выполнить вход");
          return null;
        }
      },
    }),
  ],

  session: {
    strategy: "jwt" as const,
    maxAge: 24 * 60 * 60,
    updateAge: 4 * 60 * 60,
  },

  callbacks: {
    jwt: async ({ token, user }) => {
      if (user) {
        token.id = user.id;
        token.version = user.version;
        token.login = user.login;
        token.language = user.language;
        token.role = user.role;
      }
      return token;
    },
    session: async ({ session, token }) => {
      if (token) {
        session.user.id = token.id as string;
        session.user.login = token.login as string;
        session.user.language = token.language as string;
        session.user.role = token.role ?? "student";
      }
      return session;
    },
  },
  pages: {
    signIn: "/login",
  },
  secret: process.env.NEXTAUTH_SECRET,
};
