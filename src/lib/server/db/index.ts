import { DATABASE_URL } from '$app/env/private';
import { connectDatabase } from './connect.ts';

export const db = connectDatabase(DATABASE_URL);
