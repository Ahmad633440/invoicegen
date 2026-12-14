import { auth } from '@/lib/auth/server'
import { db } from '@/lib/db'

export async function getCurrentUserRecord() {
  const { data: session, error } = await auth.getSession()

  if (error) {
    throw new Error(`Unable to verify your session: ${error.message}`)
  }

  if (!session?.user) return null

  return db.user.upsert({
    where: { email: session.user.email },
    create: {
      id: session.user.id,
      email: session.user.email,
      name: session.user.name || null,
    },
    update: { name: session.user.name || null },
  })
}
