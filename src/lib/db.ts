import { drizzle } from 'drizzle-orm/neon-http';
import { authClient } from './neon';
import * as schema from '../db/schema';

/**
 * Drizzle client configured to use the Neon Data API's SQL endpoint.
 * It automatically injects the Neon Auth JWT token into the headers.
 */
export const db = drizzle(async (sql: string, params: unknown[]) => {
  const token = await authClient.getJWTToken();

  const dataApiUrl = import.meta.env.VITE_NEON_DATA_API_URL;
  // Ensure we have a valid URL and transform it to the SQL endpoint
  const sqlEndpoint = dataApiUrl?.replace(/\/rest\/v1\/?$/, '/sql') || '';

  if (!sqlEndpoint) {
    throw new Error('VITE_NEON_DATA_API_URL is not defined');
  }

  const response = await fetch(sqlEndpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ query: sql, params }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Error from Neon SQL API: ${error}`);
  }

  // Neon SQL API returns the rows directly as an array
  return await response.json();
}, { schema });
