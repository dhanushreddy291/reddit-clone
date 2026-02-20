import {
  pgTable,
  pgSchema,
  uuid,
  text,
  timestamp,
  unique,
  boolean,
  bigint,
  integer,
  primaryKey,
} from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';
import { authenticatedRole, crudPolicy } from 'drizzle-orm/neon';

export const neonAuth = pgSchema('neon_auth');

export const userInNeonAuth = neonAuth.table(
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
    id: bigint('id', { mode: 'number' }).primaryKey().generatedByDefaultAsIdentity().notNull(),
    title: text('title').notNull(),
    content: text('content').notNull(),
    authorId: uuid('author_id')
      .notNull()
      .references(() => userInNeonAuth.id),
    authorName: text('author_name').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' })
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
  },
  (table) => [
    crudPolicy({
      role: authenticatedRole,
      read: true,
      modify: sql`(select auth.user_id() = ${table.authorId}::text)`,
    }),
  ]
);

export const comments = pgTable(
  'comments',
  {
    id: bigint('id', { mode: 'number' }).primaryKey().generatedByDefaultAsIdentity().notNull(),
    postId: bigint('post_id', { mode: 'number' })
      .notNull()
      .references(() => posts.id, { onDelete: 'cascade' }),
    content: text('content').notNull(),
    authorId: uuid('author_id')
      .notNull()
      .references(() => userInNeonAuth.id),
    authorName: text('author_name').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' })
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
  },
  (table) => [
    crudPolicy({
      role: authenticatedRole,
      read: true,
      modify: sql`(select auth.user_id() = ${table.authorId}::text)`,
    }),
  ]
);

export const postVotes = pgTable(
  'post_votes',
  {
    userId: uuid('user_id')
      .notNull()
      .references(() => userInNeonAuth.id),
    postId: bigint('post_id', { mode: 'number' })
      .notNull()
      .references(() => posts.id, { onDelete: 'cascade' }),
    vote: integer('vote').notNull(), // 1 for upvote, -1 for downvote
  },
  (table) => [
    primaryKey({ columns: [table.userId, table.postId] }),
    crudPolicy({
      role: authenticatedRole,
      read: true,
      modify: sql`(select auth.user_id() = ${table.userId}::text)`,
    }),
  ]
);

export const commentVotes = pgTable(
  'comment_votes',
  {
    userId: uuid('user_id')
      .notNull()
      .references(() => userInNeonAuth.id),
    commentId: bigint('comment_id', { mode: 'number' })
      .notNull()
      .references(() => comments.id, { onDelete: 'cascade' }),
    vote: integer('vote').notNull(), // 1 for upvote, -1 for downvote
  },
  (table) => [
    primaryKey({ columns: [table.userId, table.commentId] }),
    crudPolicy({
      role: authenticatedRole,
      read: true,
      modify: sql`(select auth.user_id() = ${table.userId}::text)`,
    }),
  ]
);
