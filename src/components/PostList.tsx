import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import PostCard from './PostCard';
import { db } from '../lib/db';
import { posts, user, comments, votes } from '../db/schema';
import { eq, sql, desc } from 'drizzle-orm';
import type { Post } from '../types';
import { neon } from '../lib/neon';

export default function PostList() {
  const [postsList, setPostsList] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const { data: session } = neon.auth.useSession();

  const fetchPosts = useCallback(async () => {
    try {
      setLoading(true);
      const currentUserId = session?.user?.id;

      const results = await db
        .select({
          id: posts.id,
          title: posts.title,
          content: posts.content,
          author: user.name,
          authorId: posts.authorId,
          createdAt: posts.createdAt,
          commentCount: sql<number>`count(distinct ${comments.id})`,
          upvotes: sql<number>`count(distinct case when ${votes.value} = 1 then ${votes.id} end)`,
          downvotes: sql<number>`count(distinct case when ${votes.value} = -1 then ${votes.id} end)`,
          userVote: currentUserId
            ? sql<number>`max(case when ${votes.userId} = ${currentUserId} then ${votes.value} else 0 end)`
            : sql<number>`0`,
        })
        .from(posts)
        .leftJoin(user, eq(posts.authorId, user.id))
        .leftJoin(comments, eq(posts.id, comments.postId))
        .leftJoin(votes, eq(posts.id, votes.postId))
        .groupBy(posts.id, user.id)
        .orderBy(desc(posts.createdAt));

      const formattedPosts: Post[] = results.map((p) => ({
        id: p.id.toString(),
        title: p.title,
        content: p.content,
        author: p.author || 'unknown',
        authorId: p.authorId,
        upvotes: Number(p.upvotes),
        downvotes: Number(p.downvotes),
        createdAt: new Date(p.createdAt),
        userVote: Number(p.userVote),
        commentCount: Number(p.commentCount),
      }));

      setPostsList(formattedPosts);
    } catch (error) {
      console.error('Failed to fetch posts:', error);
    } finally {
      setLoading(false);
    }
  }, [session?.user?.id]);

  useEffect(() => {
    fetchPosts();
  }, [fetchPosts]);

  const handleVote = async (postId: string, voteType: 'up' | 'down') => {
    if (!session?.user) {
      alert('You must be signed in to vote');
      return;
    }

    const voteValue = voteType === 'up' ? 1 : -1;
    const post = postsList.find(p => p.id === postId);
    if (!post) return;

    const currentVote = post.userVote || 0;
    const newVote = currentVote === voteValue ? 0 : voteValue;

    try {
      if (newVote === 0) {
        // Remove vote
        await db.delete(votes).where(
          sql`${votes.userId} = ${session.user.id} and ${votes.postId} = ${Number(postId)}`
        );
      } else {
        // Upsert vote
        await db.insert(votes)
          .values({
            userId: session.user.id,
            postId: Number(postId),
            value: newVote,
          })
          .onConflictDoUpdate({
            target: [votes.userId, votes.postId],
            set: { value: newVote },
          });
      }
      // Refresh posts to get updated counts
      fetchPosts();
    } catch (error) {
      console.error('Failed to vote:', error);
    }
  };

  if (loading) return <div className="loading-container"><div className="loading">Loading posts...</div></div>;

  return (
    <div className="post-list-container">
      <div className="posts-header">
        <h1>Popular Posts</h1>
        <Link to="/create-post" className="create-post-button">
          + Create Post
        </Link>
      </div>
      <div className="posts-list">
        {postsList.length === 0 ? (
          <div className="no-posts">No posts found. Be the first to post!</div>
        ) : (
          postsList.map((post) => (
            <PostCard key={post.id} post={post} onVote={handleVote} />
          ))
        )}
      </div>
    </div>
  );
}
