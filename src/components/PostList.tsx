import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import PostCard from './PostCard';
import type { Post } from '../types';
import { db } from '../neon';
import { sql } from 'drizzle-orm';
import { authClient } from '../auth';
import { votes, users } from '../db/schema';
import { eq, and } from 'drizzle-orm';

export default function PostList() {
  const [posts, setPosts] = useState<Post[]>([]);

  const fetchPosts = useCallback(async () => {
    try {
      const { data } = await authClient.getSession();
      const currentUserId = data?.user?.id || 'anon';

      const result = await db.execute(sql`
        SELECT
          p.id,
          p.title,
          p.content,
          p.created_at as "createdAt",
          p.author_id as "authorId",
          u.name as author,
          (SELECT COUNT(*) FROM comments c WHERE c.post_id = p.id) as "commentCount",
          (SELECT COALESCE(SUM(CASE WHEN v.value = 1 THEN 1 ELSE 0 END), 0) FROM votes v WHERE v.post_id = p.id) as upvotes,
          (SELECT COALESCE(SUM(CASE WHEN v.value = -1 THEN 1 ELSE 0 END), 0) FROM votes v WHERE v.post_id = p.id) as downvotes,
          (SELECT v.value FROM votes v WHERE v.post_id = p.id AND v.user_id = ${currentUserId}) as "userVote"
        FROM posts p
        LEFT JOIN users u ON p.author_id = u.id
        ORDER BY p.created_at DESC
      `);

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const mappedPosts: Post[] = (result as unknown as any[]).map((row: any) => ({
        id: row.id,
        title: row.title,
        content: row.content,
        author: row.author || 'Anonymous',
        authorId: row.authorId,
        upvotes: Number(row.upvotes),
        downvotes: Number(row.downvotes),
        createdAt: new Date(row.createdAt),
        userVote: Number(row.userVote) || 0,
        commentCount: Number(row.commentCount),
      }));

      setPosts(mappedPosts);
    } catch (error) {
      console.error('Error fetching posts:', error);
    }
  }, []);

  useEffect(() => {
    fetchPosts();
  }, [fetchPosts]);

  const handleVote = async (postId: string, voteType: 'up' | 'down') => {
    const { data } = await authClient.getSession();
    if (!data?.session) {
      alert('Please sign in to vote');
      return;
    }

    try {
      const user = data.user;
      const userId = user.id;
      const value = voteType === 'up' ? 1 : -1;

      // Ensure user exists
      await db.insert(users).values({ id: user.id, name: user.name || 'Anonymous', email: user.email || '' }).onConflictDoNothing();

      // Check existing vote
      const existingVotes = await db.select().from(votes).where(and(eq(votes.postId, postId), eq(votes.userId, userId)));
      const existingVote = existingVotes[0];

      if (existingVote) {
        if (existingVote.value === value) {
          // Remove vote if same
          await db.delete(votes).where(eq(votes.id, existingVote.id));
        } else {
          // Update vote if different
          await db.update(votes).set({ value }).where(eq(votes.id, existingVote.id));
        }
      } else {
        // Create new vote
        await db.insert(votes).values({
          postId,
          userId,
          value,
        });
      }

      // Refresh posts to update counts
      fetchPosts();
    } catch (error) {
      console.error('Error voting:', error);
    }
  };

  return (
    <div className="post-list-container">
      <div className="posts-header">
        <h1>Popular Posts</h1>
        <Link to="/create-post" className="create-post-button">
          + Create Post
        </Link>
      </div>
      <div className="posts-list">
        {posts.map((post) => (
          <PostCard key={post.id} post={post} onVote={handleVote} />
        ))}
      </div>
    </div>
  );
}
