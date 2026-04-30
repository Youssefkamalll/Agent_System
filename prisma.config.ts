import { defineConfig } from '@prisma/config';

export default defineConfig({
  schema: './prisma/schema.prisma',
  datasource: {
    // استخدمنا String() كحماية إضافية للـ Types
    url: String(process.env.DATABASE_URL),
  },
});