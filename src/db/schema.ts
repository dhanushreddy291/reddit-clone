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
} from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';
import { authenticatedRole, crudPolicy } from 'drizzle-orm/neon';

export const neonAuth = pgSchema('neon_auth');

export const user = neonAuth.table(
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
      .references(() => user.id),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' })
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
  },
  (table) => [
    crudPolicy({
      role: authenticatedRole,
      read: sql`true`,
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
    authorId: uuid('author_id')
      .notNull()
      .references(() => user.id),
    content: text('content').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' })
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
  },
  (table) => [
    crudPolicy({
      role: authenticatedRole,
      read: sql`true`,
      modify: sql`(select auth.user_id() = ${table.authorId}::text)`,
    }),
  ]
);

export const votes = pgTable(
  'votes',
  {
    id: bigint('id', { mode: 'number' }).primaryKey().generatedByDefaultAsIdentity().notNull(),
    userId: uuid('user_id')
      .notNull()
      .references(() => user.id),
    postId: bigint('post_id', { mode: 'number' })
      .references(() => posts.id, { onDelete: 'cascade' }),
    commentId: bigint('comment_id', { mode: 'number' })
      .references(() => comments.id, { onDelete: 'cascade' }),
    value: integer('value').notNull(), // 1 or -1
  },
  (table) => [
    crudPolicy({
      role: authenticatedRole,
      read: sql`true`,
      modify: sql`(select auth.user_id() = ${table.userId}::text)`,
    }),
    unique('user_post_vote').on(table.userId, table.postId),
    unique('user_comment_vote').on(table.userId, table.commentId),
  ]
);
