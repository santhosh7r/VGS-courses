import { defineConfig, env } from 'prisma/config'

// Prisma does not read .env files on its own; load the app's local env file
// (DATABASE_URL lives there and is never committed).
try {
  process.loadEnvFile('.env.local')
} catch {
  // In CI / hosting, DATABASE_URL comes from the real environment instead.
}

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
  },
  datasource: {
    url: env('DATABASE_URL'),
  },
})
