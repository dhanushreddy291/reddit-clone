# Reddit Clone with Neon Postgres

A complete Reddit clone built with React, Neon Postgres, Neon Auth, and Drizzle ORM.

## Features

- **Authentication:** Secure sign-up and login powered by Neon Auth.
- **Posts:** Create, read, and vote on posts.
- **Comments:** Leave comments on posts and vote on them.
- **Voting:** Upvote and downvote system for both posts and comments.
- **Serverless Backend:** Uses the Neon Data API for direct database access from the frontend.
- **Security:** Row Level Security (RLS) ensures users can only modify their own data.

## Tech Stack

- **Frontend:** React, Vite, TypeScript, React Router
- **Database:** Neon Postgres
- **Auth:** Neon Auth
- **ORM:** Drizzle ORM
- **Database Access:** Neon Data API

## Getting Started

See [DATABASE.md](./DATABASE.md) for detailed instructions on setting up the database, schema, and environment variables.

### Installation

1. Clone the repository
2. Install dependencies:
   ```bash
   npm install
   ```
3. Set up your `.env` file (see `DATABASE.md`)
4. Generate and run migrations:
   ```bash
   npx drizzle-kit generate
   npx drizzle-kit migrate
   ```
5. Start the development server:
   ```bash
   npm run dev
   ```

## Project Structure

- `src/db/`: Database schema and migration configuration.
- `src/components/`: React components for UI and logic.
- `src/pages/`: Page components and routing.
- `src/neon.ts`: Neon client initialization.
- `drizzle/`: Generated SQL migration files.
