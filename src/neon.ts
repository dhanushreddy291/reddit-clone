import { neon } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';
import { authClient } from './auth';
import * as schema from './db/schema';

const dataApiUrl = import.meta.env.VITE_NEON_DATA_API_URL;

export const sql = neon(dataApiUrl, {
  authToken: async () => {
    try {
      const { data } = await authClient.getSession();
      return data?.session.token ?? '';
    } catch (error) {
      console.error('Error getting token:', error);
      return '';
    }
  },
});

export const db = drizzle(sql, { schema });
