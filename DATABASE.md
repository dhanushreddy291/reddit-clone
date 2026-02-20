# Database Setup and Configuration

This Reddit clone uses Neon Postgres as its backend, leveraging the Neon Data API and Neon Auth for a serverless architecture.

## Overview

- **Database:** Neon Postgres
- **ORM:** Drizzle ORM
- **Authentication:** Neon Auth (integrated with the database)
- **Data Access:** Neon Data API (REST-based access directly from the frontend)

## Schema Design

The database schema is defined in `src/db/schema.ts` and consists of the following tables:

### 1. `neon_auth.user`
Managed by Neon Auth. Stores user information like name, email, and authentication status.

### 2. `posts`
Stores the main posts created by users.
- `id`: Bigint (Primary Key)
- `title`: Text
- `content`: Text
- `author_id`: UUID (Foreign Key to `neon_auth.user`)
- `author_name`: Text
- `created_at`: Timestamp

### 3. `comments`
Stores comments on posts.
- `id`: Bigint (Primary Key)
- `post_id`: Bigint (Foreign Key to `posts`)
- `content`: Text
- `author_id`: UUID (Foreign Key to `neon_auth.user`)
- `author_name`: Text
- `created_at`: Timestamp

### 4. `post_votes` & `comment_votes`
Track user votes on posts and comments.
- `user_id`: UUID (Foreign Key to `neon_auth.user`)
- `post_id` / `comment_id`: Bigint (Foreign Key)
- `vote`: Integer (1 for upvote, -1 for downvote)

## Row Level Security (RLS)

RLS is enabled on all tables to ensure data security. Policies are defined using Drizzle's `crudPolicy`:

- **Public Access (Read):** Authenticated users can read all posts, comments, and vote counts.
- **Owner Access (Modify):** Users can only create, update, or delete their own posts and comments.
- **Vote Integrity:** Users can only manage their own votes.

Example RLS policy for posts:
```typescript
crudPolicy({
  role: authenticatedRole,
  read: true,
  modify: sql`(select auth.user_id() = ${table.authorId}::text)`,
})
```

## Integration

### Neon Client
The application uses the `@neondatabase/neon-js` SDK. The client is initialized in `src/neon.ts`:

```typescript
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

### Data API Queries
Queries are performed directly from React components using the `neon` client.
Example:
```typescript
const { data, error } = await neon.from('posts').select('*');
```

## Setup Instructions

1. **Create a Neon Project:** Enable Neon Auth and the Data API in the Neon Console.
2. **Environment Variables:** Create a `.env` file with:
   ```env
   DATABASE_URL=your_postgres_connection_string
   VITE_NEON_DATA_API_URL=your_data_api_url
   VITE_NEON_AUTH_URL=your_auth_url
   ```
3. **Run Migrations:**
   ```bash
   npx drizzle-kit generate
   npx drizzle-kit migrate
   ```
4. **Start the App:**
   ```bash
   npm run dev
   ```
