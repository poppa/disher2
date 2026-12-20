import { drizzle } from 'drizzle-orm/node-postgres';
import * as schema from './schema.ts';

export function connectDatabase(url: string) {
  return drizzle(url, { schema });
}

export type Database = ReturnType<typeof connectDatabase>;
