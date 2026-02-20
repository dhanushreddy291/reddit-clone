import { createClient } from '@neondatabase/neon-js';
import { BetterAuthReactAdapter } from '@neondatabase/neon-js/auth/react/adapters';
import { createInternalNeonAuth } from '@neondatabase/auth';

const authUrl = import.meta.env.VITE_NEON_AUTH_URL;
const dataApiUrl = import.meta.env.VITE_NEON_DATA_API_URL;

/**
 * We create an internal auth client to access getJWTToken(),
 * which is needed for Drizzle integration but not exposed by the public NeonClient.auth.
 */
export const authClient = createInternalNeonAuth(authUrl, {
  adapter: BetterAuthReactAdapter(),
});

export const neon = createClient({
  auth: {
    url: authUrl,
    adapter: BetterAuthReactAdapter(),
  },
  dataApi: {
    url: dataApiUrl,
  },
});
