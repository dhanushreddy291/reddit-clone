import {
  pgTable,
  pgSchema,
  uuid,
  text,
  timestamp,
  unique,
  boolean,
  integer,
} from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';
import { authenticatedRole, crudPolicy, anonymousRole } from 'drizzle-orm/neon';

export const neonAuth = pgSchema('neon_auth');

export const users = neonAuth.table(
  'user',
  {
    id: uuid().defaultRandom().primaryKey().notNull(),
    name: text().notNull(),
    email: text().notNull(),
    emailVerified: boolean().notNull(),
    image: text(),
    createdAt: timestamp({ withTimezone: true, mode: 'string' })
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    updatedAt: timestamp({ withTimezone: true, mode: 'string' })
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    role: text(),
    banned: boolean(),
    banReason: text(),
    banExpires: timestamp({ withTimezone: true, mode: 'string' }),
  },
  (table) => [unique('user_email_key').on(table.email)]
);

export const posts = pgTable(
  'posts',
  {
    id: uuid('id').defaultRandom().primaryKey().notNull(),
    title: text('title').notNull(),
    content: text('content').notNull(),
    authorId: uuid('author_id')
      .notNull()
      .references(() => users.id),
    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    crudPolicy({
      role: authenticatedRole,
      read: true,
      modify: sql`(select auth.user_id() = ${table.authorId}::text)`,
    }),
    crudPolicy({
      role: anonymousRole,
      read: true,
      modify: false,
    }),
  ]
);

export const comments = pgTable(
  'comments',
  {
    id: uuid('id').defaultRandom().primaryKey().notNull(),
    postId: uuid('post_id')
      .notNull()
      .references(() => posts.id, { onDelete: 'cascade' }),
    content: text('content').notNull(),
    authorId: uuid('author_id')
      .notNull()
      .references(() => users.id),
    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    crudPolicy({
      role: authenticatedRole,
      read: true,
      modify: sql`(select auth.user_id() = ${table.authorId}::text)`,
    }),
    crudPolicy({
      role: anonymousRole,
      read: true,
      modify: false,
    }),
  ]
);

export const votes = pgTable(
  'votes',
  {
    id: uuid('id').defaultRandom().primaryKey().notNull(),
    postId: uuid('post_id').references(() => posts.id, { onDelete: 'cascade' }),
    commentId: uuid('comment_id').references(() => comments.id, { onDelete: 'cascade' }),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id),
    voteType: integer('vote_type').notNull(), // 1 for upvote, -1 for downvote
  },
  (table) => [
    crudPolicy({
      role: authenticatedRole,
      read: true,
      modify: sql`(select auth.user_id() = ${table.userId}::text)`,
    }),
    crudPolicy({
      role: anonymousRole,
      read: true,
      modify: false,
    }),
  ]
);
