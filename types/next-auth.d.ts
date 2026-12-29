import "next-auth";

declare module "next-auth" {
  interface User {
    version: number;
    id: string;
    login: string;
    email: string;
    language: string;
    role: "teacher" | "student" | "admin";
  }

  interface Session {
    user: {
      id: string;
      login: string;
      email: string;
      language: string;
      role: "teacher" | "student" | "admin";
    };
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    version: number;
    id: string;
    login: string;
    language: string;
    role: "teacher" | "student" | "admin";
  }
}
