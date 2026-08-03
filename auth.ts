import bcrypt from "bcryptjs";
import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const credentialsSchema = z.object({
  email: z.email(),
  password: z.string().min(1),
});

export const { handlers, auth, signIn, signOut } = NextAuth({
  session: { strategy: "jwt" },
  pages: { signIn: "/login" },
  providers: [
    Credentials({
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      authorize: async (rawCredentials) => {
        const parsed = credentialsSchema.safeParse(rawCredentials);
        if (!parsed.success) {
          return null;
        }

        const adminUser = await prisma.adminUser.findUnique({
          where: { email: parsed.data.email },
        });
        if (!adminUser) {
          return null;
        }

        const isValidPassword = await bcrypt.compare(parsed.data.password, adminUser.passwordHash);
        if (!isValidPassword) {
          return null;
        }

        return { id: adminUser.id, email: adminUser.email, name: adminUser.name };
      },
    }),
  ],
});
