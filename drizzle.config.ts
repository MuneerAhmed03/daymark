import { defineConfig } from 'drizzle-kit'
export default defineConfig({
  dialect: 'sqlite',
  schema: './backend/storage/schema.ts',
  out: './backend/storage/migrations',
})
