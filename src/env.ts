import { defineEnvVars } from '@sveltejs/kit/env'

export const variables = defineEnvVars({
  DATABASE_URL: {},
  BETTER_AUTH_URL: {},
  BETTER_AUTH_SECRET: {
    schema(value) {
      if (!value)
        throw new Error(
          'Set BETTER_AUTH_SECRET in .env before starting Disher.',
        )
      return value
    },
  },
  SMTP_URL: {},
  MAIL_FROM: {},
  RECIPE_IMAGE_DIR: {
    schema: (value) => value || undefined,
  },
  MAILPIT_URL: {
    schema: (value) => (value ? new URL(value).origin : undefined),
  },
})
