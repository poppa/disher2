import { connectDatabase } from '../db/connect.ts'
import { bootstrapFirstAdmin } from './accounts.ts'

async function main() {
  const email = process.argv[2]?.trim()
  if (!email || process.argv.length !== 3) {
    throw new Error('Usage: npm run admin:bootstrap -- <account-email>')
  }

  const url = process.env.DATABASE_URL
  if (!url)
    throw new Error('Set DATABASE_URL before bootstrapping the first Admin.')

  const db = connectDatabase(url)
  try {
    const result = await bootstrapFirstAdmin(db, email)
    if (result.status === 'admin-exists') {
      throw new Error(
        'An Admin already exists. Assign additional roles from Disher.',
      )
    }
    if (result.status === 'account-not-found') {
      throw new Error(
        'No verified account was found for this email. Sign in through Mailpit first.',
      )
    }
    console.log(`Promoted ${result.account.email} to Admin.`)
  } finally {
    await db.$client.end()
  }
}

try {
  await main()
} catch (error) {
  console.error(
    error instanceof Error
      ? error.message
      : 'Could not bootstrap the first Admin.',
  )
  process.exitCode = 1
}
