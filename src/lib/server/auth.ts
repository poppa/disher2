import { getRequestEvent } from '$app/server'
import {
  BETTER_AUTH_SECRET,
  BETTER_AUTH_URL,
  MAIL_FROM,
  SMTP_URL,
} from '$app/env/private'
import { drizzleAdapter } from '@better-auth/drizzle-adapter'
import { betterAuth } from 'better-auth'
import { magicLink } from 'better-auth/plugins'
import { sveltekitCookies } from 'better-auth/svelte-kit'
import nodemailer from 'nodemailer'
import { roles } from '#lib/roles.ts'
import { db } from './db/index.ts'
import * as schema from './db/schema.ts'

const mail = nodemailer.createTransport(SMTP_URL)

export const auth = betterAuth({
  appName: 'Disher',
  baseURL: BETTER_AUTH_URL,
  secret: BETTER_AUTH_SECRET,
  database: drizzleAdapter(db, { provider: 'pg', schema }),
  user: {
    additionalFields: {
      role: {
        type: schema.userRole.enumValues,
        defaultValue: roles.user,
        input: false,
      },
    },
  },
  plugins: [
    magicLink({
      storeToken: 'hashed',
      async sendMagicLink({ email, url }) {
        await mail.sendMail({
          from: MAIL_FROM,
          to: email,
          subject: 'Your Disher sign-in link',
          text: `Use this link to sign in to Disher.\n\n${url}\n\nIf you didn’t request a link, you can ignore this email.`,
        })
      },
    }),
    sveltekitCookies(getRequestEvent),
  ],
})
