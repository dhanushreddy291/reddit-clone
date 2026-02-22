import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import type { Post, Comment } from '../types';
import { db } from '../neon';
import { comments, users, votes } from '../db/schema';
import { eq, and, sql } from 'drizzle-orm';
import { authClient } from '../auth';

export default function PostDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [post, setPost] = useState<Post | null>(null);
  const [commentsList, setCommentsList] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  const fetchPostAndComments = useCallback(async (postId: string) => {
    try {
      const { data } = await authClient.getSession();
      const currentUserId = data?.user?.id || 'anon';

      // Fetch Post
      const postResult = await db.execute(sql`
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
        WHERE p.id = ${postId}
      `);

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      if ((postResult as unknown as any[]).length === 0) {
        navigate('/');
        return;
      }

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const row = (postResult as unknown as any[])[0];
      const mappedPost: Post = {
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
      };
      setPost(mappedPost);

      // Fetch Comments
      const commentsResult = await db.execute(sql`
        SELECT
          c.id,
          c.content,
          c.created_at as "createdAt",
          c.author_id as "authorId",
          u.name as author,
          (SELECT COALESCE(SUM(CASE WHEN v.value = 1 THEN 1 ELSE 0 END), 0) FROM votes v WHERE v.comment_id = c.id) as upvotes,
          (SELECT COALESCE(SUM(CASE WHEN v.value = -1 THEN 1 ELSE 0 END), 0) FROM votes v WHERE v.comment_id = c.id) as downvotes,
          (SELECT v.value FROM votes v WHERE v.comment_id = c.id AND v.user_id = ${currentUserId}) as "userVote"
        FROM comments c
        LEFT JOIN users u ON c.author_id = u.id
        WHERE c.post_id = ${postId}
        ORDER BY c.created_at ASC
      `);

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const mappedComments: Comment[] = (commentsResult as unknown as any[]).map((row: any) => ({
        id: row.id,
        postId: postId,
        content: row.content,
        author: row.author || 'Anonymous',
        authorId: row.authorId,
        upvotes: Number(row.upvotes),
        downvotes: Number(row.downvotes),
        createdAt: new Date(row.createdAt),
        userVote: Number(row.userVote) || 0,
      }));
      setCommentsList(mappedComments);
    } catch (error) {
      console.error('Error fetching post:', error);
    } finally {
      setIsLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    if (id) {
      fetchPostAndComments(id);
    }
  }, [id, fetchPostAndComments]);

  const handleVote = async (voteType: 'up' | 'down') => {
    const { data } = await authClient.getSession();
    if (!post || !data?.session) return;
    
    try {
      const user = data.user;
      const userId = user.id;
      const value = voteType === 'up' ? 1 : -1;

      // Ensure user exists
      await db.insert(users).values({ id: user.id, name: user.name || 'Anonymous', email: user.email || '' }).onConflictDoNothing();

      const existingVotes = await db.select().from(votes).where(and(eq(votes.postId, post.id), eq(votes.userId, userId)));
      const existingVote = existingVotes[0];

      if (existingVote) {
        if (existingVote.value === value) {
          await db.delete(votes).where(eq(votes.id, existingVote.id));
        } else {
          await db.update(votes).set({ value }).where(eq(votes.id, existingVote.id));
        }
      } else {
        await db.insert(votes).values({ postId: post.id, userId, value });
      }

      fetchPostAndComments(post.id);
    } catch (error) {
      console.error('Error voting on post:', error);
    }
  };

  const handleCommentVote = async (commentId: string, voteType: 'up' | 'down') => {
    const { data } = await authClient.getSession();
    if (!data?.session) return;

    try {
      const user = data.user;
      const userId = user.id;
      const value = voteType === 'up' ? 1 : -1;

       // Ensure user exists
      await db.insert(users).values({ id: user.id, name: user.name || 'Anonymous', email: user.email || '' }).onConflictDoNothing();

      const existingVotes = await db.select().from(votes).where(and(eq(votes.commentId, commentId), eq(votes.userId, userId)));
      const existingVote = existingVotes[0];

      if (existingVote) {
        if (existingVote.value === value) {
          await db.delete(votes).where(eq(votes.id, existingVote.id));
        } else {
          await db.update(votes).set({ value }).where(eq(votes.id, existingVote.id));
        }
      } else {
        await db.insert(votes).values({ commentId, userId, value });
      }

      if (post) fetchPostAndComments(post.id);
    } catch (error) {
      console.error('Error voting on comment:', error);
    }
  };

  const handleSubmitComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim() || !post) return;

    try {
      const { data } = await authClient.getSession();
      const user = data?.user;
      if (!user) throw new Error('User not found');

       // Ensure user exists
      await db.insert(users).values({ id: user.id, name: user.name || 'Anonymous', email: user.email || '' }).onConflictDoNothing();

      await db.insert(comments).values({
        postId: post.id,
        content: newComment.trim(),
        authorId: user.id,
      });

      setNewComment('');
      fetchPostAndComments(post.id);
    } catch (error) {
      console.error('Error adding comment:', error);
    }
  };

  if (isLoading) {
    return <div className="loading">Loading post...</div>;
  }

  if (!post) return null;

  return (
    <div className="post-detail-container">
      <div className="post-detail-card">
        <div className="post-detail-header">
          <button onClick={() => navigate('/')} className="back-button">
            ← Back
          </button>
        </div>
        <div className="post-detail-content">
          <div className="vote-section">
            <button
              className={`vote-button upvote ${post.userVote === 1 ? 'active' : ''}`}
              onClick={() => handleVote('up')}
              title="Upvote"
            >
              ▲
            </button>
            <span className="vote-count">{post.upvotes - post.downvotes}</span>
            <button
              className={`vote-button downvote ${post.userVote === -1 ? 'active' : ''}`}
              onClick={() => handleVote('down')}
              title="Downvote"
            >
              ▼
            </button>
          </div>
          <div className="post-detail-main">
            <div className="post-meta">
              <span className="post-author">Posted by u/{post.author}</span>
              <span className="post-date">
                {new Date(post.createdAt).toLocaleString()}
              </span>
            </div>
            <h1 className="post-detail-title">{post.title}</h1>
            <p className="post-detail-text">{post.content}</p>
          </div>
        </div>
        <div className="comments-section">
          <h2>{commentsList.length} Comments</h2>
          <form onSubmit={handleSubmitComment} className="comment-form">
            <textarea
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              placeholder="What are your thoughts?"
              rows={4}
            />
            <button type="submit" className="submit-comment-button">
              Comment
            </button>
          </form>
          <div className="comments-list">
            {commentsList.map((comment) => (
              <div key={comment.id} className="comment-card">
                <div className="comment-vote-section">
                  <button
                    className={`vote-button upvote ${comment.userVote === 1 ? 'active' : ''}`}
                    onClick={() => handleCommentVote(comment.id, 'up')}
                  >
                    ▲
                  </button>
                  <span className="vote-count">{comment.upvotes - comment.downvotes}</span>
                  <button
                    className={`vote-button downvote ${comment.userVote === -1 ? 'active' : ''}`}
                    onClick={() => handleCommentVote(comment.id, 'down')}
                  >
                    ▼
                  </button>
                </div>
                <div className="comment-content">
                  <div className="comment-meta">
                    <span className="comment-author">u/{comment.author}</span>
                    <span className="comment-date">
                      {new Date(comment.createdAt).toLocaleString()}
                    </span>
                  </div>
                  <p className="comment-text">{comment.content}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
