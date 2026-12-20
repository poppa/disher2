import { DATABASE_URL } from '$app/env/private';
import { drizzle } from 'drizzle-orm/node-postgres';
import * as schema from './schema.ts';

export const db = drizzle(DATABASE_URL, { schema });
