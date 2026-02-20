# Reddit Clone backed by Neon Postgres

This is a Reddit clone built with React, Vite, Drizzle ORM, and Neon Postgres.

## Features

- **Neon Auth**: Seamless authentication with Neon Auth.
- **Neon Data API**: Secure database access via HTTP, eliminating the need for a backend server.
- **Drizzle ORM**: Type-safe database schema and queries integrated with the Neon Data API.
- **Row-Level Security (RLS)**: Fine-grained access control enforced at the database level.
- **Reddit Core Functionality**: Create posts, view popular posts, comment, and vote.

## Database Setup

### Schema Design

The application uses the following tables:

- `neon_auth.user`: User profiles managed by Neon Auth.
- `public.posts`: User-generated posts.
- `public.comments`: Comments on posts.
- `public.votes`: Upvotes and downvotes on posts and comments.

### Row-Level Security (RLS)

RLS policies are defined using Drizzle's `crudPolicy` helper:

- `posts`: Anyone can read; only the author can modify.
- `comments`: Anyone can read; only the author can modify.
- `votes`: Anyone can read; only the owner can modify.

The policies use `auth.user_id()` to securely identify the authenticated user.

### Drizzle Configuration

Drizzle is configured to work with the Neon Data API's SQL endpoint. A custom client in `src/lib/db.ts` handles the injection of the Neon Auth JWT into the `Authorization` header.

## Getting Started

1. **Environment Variables**:
   Create a `.env` file with the following:
   ```env
   VITE_NEON_DATA_API_URL=your_neon_data_api_url (rest/v1 endpoint)
   VITE_NEON_AUTH_URL=your_neon_auth_url
   DATABASE_URL=your_neon_connection_string (for migrations)
   ```

2. **Install Dependencies**:
   ```bash
   npm install
   ```

3. **Database Migrations**:
   ```bash
   npx drizzle-kit generate
   npx drizzle-kit migrate
   ```

4. **Run Development Server**:
   ```bash
   npm run dev
   ```

## Implementation Details

### Neon Integration

The application uses `@neondatabase/neon-js` for authentication and to manage sessions. The Drizzle ORM is integrated with the Neon Data API by providing a custom fetcher that retrieves the current JWT from the Neon client.

```typescript
// src/lib/db.ts snippet
export const db = drizzle(async (sql, params) => {
  const { data: session } = await authClient.auth.getSession();
  const token = session?.jwt;
  // ... fetch from /sql endpoint ...
});
```
