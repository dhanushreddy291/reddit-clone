import { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { db } from '../lib/db';
import { posts, user, comments, votes } from '../db/schema';
import { eq, sql, desc, and, isNull } from 'drizzle-orm';
import { neon } from '../lib/neon';
import type { Post, Comment } from '../types';

export default function PostDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data: session } = neon.auth.useSession();
  const prevIdRef = useRef<string | undefined>(undefined);
  const [post, setPost] = useState<Post | null>(null);
  const [commentsList, setCommentsList] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState('');
  const [loading, setLoading] = useState(true);

  const fetchPostAndComments = useCallback(async () => {
    if (!id) return;
    try {
      setLoading(true);
      const currentUserId = session?.user?.id;
      const postIdNum = Number(id);

      // Fetch Post
      const postResults = await db
        .select({
          id: posts.id,
          title: posts.title,
          content: posts.content,
          author: user.name,
          authorId: posts.authorId,
          createdAt: posts.createdAt,
          upvotes: sql<number>`count(distinct case when ${votes.value} = 1 then ${votes.id} end)`,
          downvotes: sql<number>`count(distinct case when ${votes.value} = -1 then ${votes.id} end)`,
          userVote: currentUserId
            ? sql<number>`max(case when ${votes.userId} = ${currentUserId} then ${votes.value} else 0 end)`
            : sql<number>`0`,
        })
        .from(posts)
        .leftJoin(user, eq(posts.authorId, user.id))
        .leftJoin(votes, and(eq(posts.id, votes.postId), isNull(votes.commentId)))
        .where(eq(posts.id, postIdNum))
        .groupBy(posts.id, user.id);

      if (postResults.length === 0) {
        setPost(null);
      } else {
        const p = postResults[0];
        setPost({
          id: p.id.toString(),
          title: p.title,
          content: p.content,
          author: p.author || 'unknown',
          authorId: p.authorId,
          upvotes: Number(p.upvotes),
          downvotes: Number(p.downvotes),
          createdAt: new Date(p.createdAt),
          userVote: Number(p.userVote),
        });
      }

      // Fetch Comments
      const commentResults = await db
        .select({
          id: comments.id,
          postId: comments.postId,
          content: comments.content,
          author: user.name,
          authorId: comments.authorId,
          createdAt: comments.createdAt,
          upvotes: sql<number>`count(distinct case when ${votes.value} = 1 then ${votes.id} end)`,
          downvotes: sql<number>`count(distinct case when ${votes.value} = -1 then ${votes.id} end)`,
          userVote: currentUserId
            ? sql<number>`max(case when ${votes.userId} = ${currentUserId} then ${votes.value} else 0 end)`
            : sql<number>`0`,
        })
        .from(comments)
        .leftJoin(user, eq(comments.authorId, user.id))
        .leftJoin(votes, eq(comments.id, votes.commentId))
        .where(eq(comments.postId, postIdNum))
        .groupBy(comments.id, user.id)
        .orderBy(desc(comments.createdAt));

      const formattedComments: Comment[] = commentResults.map((c) => ({
        id: c.id.toString(),
        postId: c.postId.toString(),
        content: c.content,
        author: c.author || 'unknown',
        authorId: c.authorId,
        upvotes: Number(c.upvotes),
        downvotes: Number(c.downvotes),
        createdAt: new Date(c.createdAt),
        userVote: Number(c.userVote),
      }));

      setCommentsList(formattedComments);
    } catch (error) {
      console.error('Failed to fetch post and comments:', error);
    } finally {
      setLoading(false);
    }
  }, [id, session?.user?.id]);

  useEffect(() => {
    if (id !== prevIdRef.current) {
      prevIdRef.current = id;
      fetchPostAndComments();
    }
  }, [id, fetchPostAndComments]);

  const handleVote = async (voteType: 'up' | 'down') => {
    if (!session?.user || !post) {
      alert('You must be signed in to vote');
      return;
    }

    const voteValue = voteType === 'up' ? 1 : -1;
    const currentVote = post.userVote || 0;
    const newVote = currentVote === voteValue ? 0 : voteValue;

    try {
      if (newVote === 0) {
        await db.delete(votes).where(
          and(
            eq(votes.userId, session.user.id),
            eq(votes.postId, Number(post.id)),
            isNull(votes.commentId)
          )
        );
      } else {
        await db.insert(votes)
          .values({
            userId: session.user.id,
            postId: Number(post.id),
            value: newVote,
          })
          .onConflictDoUpdate({
            target: [votes.userId, votes.postId],
            set: { value: newVote },
          });
      }
      fetchPostAndComments();
    } catch (error) {
      console.error('Failed to vote:', error);
    }
  };

  const handleCommentVote = async (commentId: string, voteType: 'up' | 'down') => {
    if (!session?.user) {
      alert('You must be signed in to vote');
      return;
    }

    const voteValue = voteType === 'up' ? 1 : -1;
    const comment = commentsList.find(c => c.id === commentId);
    if (!comment) return;

    const currentVote = comment.userVote || 0;
    const newVote = currentVote === voteValue ? 0 : voteValue;

    try {
      if (newVote === 0) {
        await db.delete(votes).where(
          and(
            eq(votes.userId, session.user.id),
            eq(votes.commentId, Number(commentId))
          )
        );
      } else {
        await db.insert(votes)
          .values({
            userId: session.user.id,
            commentId: Number(commentId),
            value: newVote,
          })
          .onConflictDoUpdate({
            target: [votes.userId, votes.commentId],
            set: { value: newVote },
          });
      }
      fetchPostAndComments();
    } catch (error) {
      console.error('Failed to vote on comment:', error);
    }
  };

  const handleSubmitComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session?.user) {
      alert('You must be signed in to comment');
      return;
    }
    
    if (!newComment.trim()) {
      alert('Please enter a comment');
      return;
    }

    try {
      await db.insert(comments).values({
        postId: Number(id),
        authorId: session.user.id,
        content: newComment.trim(),
      });
      setNewComment('');
      fetchPostAndComments();
    } catch (error) {
      console.error('Failed to submit comment:', error);
    }
  };

  if (loading) {
    return <div className="loading-container"><div className="loading">Loading post...</div></div>;
  }

  if (!post) {
    return <div className="error-container">Post not found</div>;
  }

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
