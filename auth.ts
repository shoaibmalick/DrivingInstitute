import bcrypt from "bcryptjs";
import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { z } from "zod";
import { isFeatureEnabled } from "@/lib/features";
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
      id: "admin",
      name: "Admin",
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

        return { id: adminUser.id, email: adminUser.email, name: adminUser.name, role: "admin" };
      },
    }),
    // Separate credential space from AdminUser — see CLAUDE.md's Auth.js v5
    // note and prisma/schema.prisma's Customer model comment.
    Credentials({
      id: "customer",
      name: "Customer",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      authorize: async (rawCredentials) => {
        if (!isFeatureEnabled("customerAccounts")) {
          return null;
        }

        const parsed = credentialsSchema.safeParse(rawCredentials);
        if (!parsed.success) {
          return null;
        }

        const customer = await prisma.customer.findUnique({
          where: { email: parsed.data.email },
        });
        if (!customer) {
          return null;
        }

        const isValidPassword = await bcrypt.compare(parsed.data.password, customer.passwordHash);
        if (!isValidPassword) {
          return null;
        }

        return { id: customer.id, email: customer.email, name: customer.name, role: "customer" };
      },
    }),
  ],
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        // `user.role` is set by both authorize() callbacks above.
        token.role = (user as { role: "admin" | "customer" }).role;
      }
      return token;
    },
    session({ session, token }) {
      // Cast is safe: token.role is only ever set (in the jwt callback above)
      // to "admin" or "customer" — TS's inferred type for token.role here
      // doesn't reflect our next-auth/jwt module augmentation precisely.
      const role = token.role as ("admin" | "customer") | undefined;
      if (role) {
        session.user.role = role;
      }
      return session;
    },
  },
});
