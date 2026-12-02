import { PrismaClient } from '@prisma/client'

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

export const db =
  globalForPrisma.prisma ??
  new PrismaClient({
    // لا نسجل الاستعلامات — لمنع تسريب محتوى دروس الطلاب في السجلات
  })

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = db