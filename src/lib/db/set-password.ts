/**
 * Give one account a new password: npm run set-password -- <username>
 * The password is asked for, so it never lands in the shell history.
 */
import 'dotenv/config'
import { createInterface } from 'node:readline/promises'
import mongoose from 'mongoose'
import { hashPassword } from '../auth/password'
import { connectDB } from './connection'
import { User } from './models'

async function main() {
  const username = process.argv[2]?.trim().toLowerCase()
  if (!username) throw new Error('Usage: npm run set-password -- <username>')

  await connectDB()
  if (!await User.exists({ username })) throw new Error(`No account named "${username}"`)

  const prompt = createInterface({ input: process.stdin, output: process.stdout })
  const password = await prompt.question(`New password for ${username} (at least 12 characters): `)
  prompt.close()
  if (password.length < 12) throw new Error('Too short. Nothing was changed.')

  await User.updateOne({ username }, { $set: { passwordHash: await hashPassword(password) } })
  // Older versions kept a readable copy of every password. Remove them all.
  await User.collection.updateMany({}, { $unset: { demoPassword: '' } })
  console.log(`Password changed for ${username}.`)
}

main()
  .catch((e) => { console.error(e instanceof Error ? e.message : e); process.exitCode = 1 })
  .finally(() => mongoose.disconnect())
