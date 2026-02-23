# Reddit Clone Database Documentation

This document describes the database setup, schema design, and security configuration for the Reddit Clone application.

## Overview

The application uses **Neon Postgres** as the main database, **Neon Auth** for authentication, and the **Neon Data API** for secure and efficient database queries directly from the frontend.

## Database Setup

1.  **Provision Neon Project**: Create a new Neon project in the Neon Console.
2.  **Enable Neon Auth**: In the Neon Console, enable "Auth" for your project.
3.  **Enable Neon Data API**: Go to the "Data API" page in your Neon dashboard.
    -   Ensure "Use Neon Auth" is selected.
    -   Ensure "Grant public schema access" is enabled.
    -   Click "Enable Data API".
4.  **Environment Variables**: Add the following to your `.env` or deployment settings:
    -   `VITE_NEON_DATA_API_URL`: The URL provided in the Data API page.
    -   `VITE_NEON_AUTH_URL`: The URL provided in the Auth page.
    -   `DATABASE_URL`: Your Neon connection string (used only for Drizzle migrations).

## Schema Design

The schema is defined using **Drizzle ORM** and includes the following tables:

### Users (`neon_auth.user`)
Managed by Neon Auth. Stores user profiles, including names and emails.

### Posts (`public.posts`)
- `id`: UUID (Primary Key)
- `title`: Text
- `content`: Text
- `author_id`: UUID (Foreign Key to `neon_auth.user.id`)
- `created_at`: Timestamp

### Comments (`public.comments`)
- `id`: UUID (Primary Key)
- `post_id`: UUID (Foreign Key to `posts.id`)
- `content`: Text
- `author_id`: UUID (Foreign Key to `neon_auth.user.id`)
- `created_at`: Timestamp

### Votes (`public.votes`)
- `id`: UUID (Primary Key)
- `post_id`: UUID (Foreign Key to `posts.id`, nullable)
- `comment_id`: UUID (Foreign Key to `comments.id`, nullable)
- `user_id`: UUID (Foreign Key to `neon_auth.user.id`)
- `vote_type`: Integer (1 for upvote, -1 for downvote)

## Row Level Security (RLS)

RLS is enabled on all tables in the `public` schema to ensure data security.

### Policies

-   **Public Access**: All users (including anonymous) can read posts, comments, and votes.
-   **Authenticated Access**:
    -   **Create**: Authenticated users can create posts, comments, and votes. The `author_id` or `user_id` must match the authenticated user's ID (`auth.user_id()`).
    -   **Update/Delete**: Users can only modify or delete their own data. Policies use `auth.user_id() = author_id::text` to enforce this.

## Drizzle Migration Workflow

1.  **Define Schema**: Edit `src/db/schema.ts`.
2.  **Generate Migration**: Run `npx drizzle-kit generate`.
3.  **Apply Migration**: Run `npx drizzle-kit migrate` (requires `DATABASE_URL`).

## Integration with Neon JS SDK

The frontend uses `@neondatabase/neon-js` to interact with the database.

```typescript
import { createClient } from '@neondatabase/neon-js';

export const neon = createClient({
  auth: {
    url: import.meta.env.VITE_NEON_AUTH_URL,
    adapter: BetterAuthReactAdapter(),
  },
  dataApi: {
    url: import.meta.env.VITE_NEON_DATA_API_URL,
  },
});
```

Queries are performed using the `neon.from('table').select(...)` syntax, which automatically handles authentication tokens and respects RLS policies.
