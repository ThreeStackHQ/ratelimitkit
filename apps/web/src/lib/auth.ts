import NextAuth from 'next-auth'
import Google from 'next-auth/providers/google'
import Resend from 'next-auth/providers/resend'
import { DrizzleAdapter } from '@auth/drizzle-adapter'
import { db } from '@ratelimitkit/db'
import { workspaces, workspaceMembers } from '@ratelimitkit/db'

export const { handlers, signIn, signOut, auth } = NextAuth({
  adapter: DrizzleAdapter(db),
  providers: [
    Google({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    }),
    Resend({
      from: 'noreply@ratelimitkit.threestack.io',
    }),
  ],
  callbacks: {
    async session({ session, user }) {
      if (session.user) {
        session.user.id = user.id
        // Attach workspace info
        const membership = await db.query.workspaceMembers.findFirst({
          where: (m, { eq }) => eq(m.userId, user.id),
          with: { workspace: true },
        })
        // @ts-ignore — extend session type
        session.user.workspaceId = membership?.workspaceId
      }
      return session
    },
  },
  events: {
    async createUser({ user }) {
      // Auto-create workspace for new users
      if (!user.email) return
      const slug = user.email.split('@')[0].toLowerCase().replace(/[^a-z0-9]/g, '-')
      const name = user.name ?? user.email.split('@')[0]

      const [workspace] = await db
        .insert(workspaces)
        .values({ name: `${name}'s workspace`, slug: `${slug}-${Date.now()}` })
        .returning()

      if (workspace && user.id) {
        await db.insert(workspaceMembers).values({
          workspaceId: workspace.id,
          userId: user.id,
          role: 'owner',
        })
      }
    },
  },
  pages: {
    signIn: '/auth/signin',
    error: '/auth/error',
  },
})
