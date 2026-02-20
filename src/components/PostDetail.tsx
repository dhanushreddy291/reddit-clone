import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import type { Post, Comment } from '../types';
import { neon } from '../neon';

export default function PostDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data: session } = neon.auth.useSession();
  const [post, setPost] = useState<Post | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchPostAndComments() {
      if (!id) return;
      setLoading(true);
      try {
        const numId = parseInt(id);

        // Fetch post
        const { data: postData, error: postError } = await neon
          .from('posts')
          .select('*')
          .eq('id', numId)
          .single();

        if (postError) throw postError;

        // Fetch post votes
        const { data: postVotesData } = await neon
          .from('post_votes')
          .select('*')
          .eq('post_id', numId);

        // Fetch comments
        const { data: commentsData } = await neon
          .from('comments')
          .select('*')
          .eq('post_id', numId)
          .order('created_at', { ascending: true });

        // Fetch comment votes
        const commentIds = (commentsData || []).map(c => c.id);
        let commentVotesData: { user_id: string; comment_id: number; vote: number }[] = [];
        if (commentIds.length > 0) {
            const { data } = await neon
                .from('comment_votes')
                .select('*')
                .in('comment_id', commentIds);
            commentVotesData = data || [];
        }

        if (postData) {
            const upvotes = (postVotesData || []).filter(v => v.vote === 1).length;
            const downvotes = (postVotesData || []).filter(v => v.vote === -1).length;
            const userVote = session?.user ? ((postVotesData || []).find(v => v.user_id === session.user.id)?.vote || 0) : 0;

            setPost({
                id: postData.id.toString(),
                title: postData.title,
                content: postData.content,
                author: postData.author_name,
                authorId: postData.author_id,
                upvotes,
                downvotes,
                createdAt: new Date(postData.created_at),
                userVote,
                commentCount: (commentsData || []).length,
            });
        }

        if (commentsData) {
            const mappedComments: Comment[] = commentsData.map(c => {
                const cVotes = commentVotesData.filter(v => v.comment_id === c.id);
                const upvotes = cVotes.filter(v => v.vote === 1).length;
                const downvotes = cVotes.filter(v => v.vote === -1).length;
                const userVote = session?.user ? (cVotes.find(v => v.user_id === session.user.id)?.vote || 0) : 0;

                return {
                    id: c.id.toString(),
                    postId: c.post_id.toString(),
                    content: c.content,
                    author: c.author_name,
                    authorId: c.author_id,
                    upvotes,
                    downvotes,
                    createdAt: new Date(c.created_at),
                    userVote,
                };
            });
            setComments(mappedComments);
        }

      } catch (error) {
        console.error('Error fetching post:', error);
      } finally {
        setLoading(false);
      }
    }

    fetchPostAndComments();
  }, [id, session]);

  const handleVote = async (voteType: 'up' | 'down') => {
    if (!post || !session?.user || !id) return;
    
    const voteChange = voteType === 'up' ? 1 : -1;
    const currentVote = post.userVote || 0;
    const newVote = currentVote === voteChange ? 0 : voteChange;

    // Optimistic update
    setPost(p => {
        if (!p) return null;
        let newUpvotes = p.upvotes;
        let newDownvotes = p.downvotes;

        if (currentVote === 1) newUpvotes--;
        if (currentVote === -1) newDownvotes--;

        if (newVote === 1) newUpvotes++;
        if (newVote === -1) newDownvotes++;

        return {
            ...p,
            upvotes: newUpvotes,
            downvotes: newDownvotes,
            userVote: newVote
        };
    });

    try {
        const numPostId = parseInt(id);
        if (newVote === 0) {
            await neon.from('post_votes')
                .delete()
                .eq('post_id', numPostId)
                .eq('user_id', session.user.id);
        } else {
            const { data: existingVote } = await neon.from('post_votes')
                .select('*')
                .eq('post_id', numPostId)
                .eq('user_id', session.user.id)
                .single();

            if (existingVote) {
                await neon.from('post_votes')
                    .update({ vote: newVote })
                    .eq('post_id', numPostId)
                    .eq('user_id', session.user.id);
            } else {
                await neon.from('post_votes')
                    .insert({
                        post_id: numPostId,
                        user_id: session.user.id,
                        vote: newVote
                    });
            }
        }
    } catch (error) {
        console.error('Error voting on post:', error);
    }
  };

  const handleCommentVote = async (commentId: string, voteType: 'up' | 'down') => {
    if (!session?.user) return;

    const comment = comments.find(c => c.id === commentId);
    if (!comment) return;

    const voteChange = voteType === 'up' ? 1 : -1;
    const currentVote = comment.userVote || 0;
    const newVote = currentVote === voteChange ? 0 : voteChange;

    // Optimistic update
    setComments(prev => prev.map(c => {
        if (c.id !== commentId) return c;
        let newUpvotes = c.upvotes;
        let newDownvotes = c.downvotes;

        if (currentVote === 1) newUpvotes--;
        if (currentVote === -1) newDownvotes--;

        if (newVote === 1) newUpvotes++;
        if (newVote === -1) newDownvotes++;

        return {
            ...c,
            upvotes: newUpvotes,
            downvotes: newDownvotes,
            userVote: newVote
        };
    }));

    try {
        const numCommentId = parseInt(commentId);
        if (newVote === 0) {
            await neon.from('comment_votes')
                .delete()
                .eq('comment_id', numCommentId)
                .eq('user_id', session.user.id);
        } else {
            const { data: existingVote } = await neon.from('comment_votes')
                .select('*')
                .eq('comment_id', numCommentId)
                .eq('user_id', session.user.id)
                .single();

            if (existingVote) {
                await neon.from('comment_votes')
                    .update({ vote: newVote })
                    .eq('comment_id', numCommentId)
                    .eq('user_id', session.user.id);
            } else {
                await neon.from('comment_votes')
                    .insert({
                        comment_id: numCommentId,
                        user_id: session.user.id,
                        vote: newVote
                    });
            }
        }
    } catch (error) {
        console.error('Error voting on comment:', error);
    }
  };

  const handleSubmitComment = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!session?.user) {
        alert('Please sign in to comment');
        return;
    }

    if (!newComment.trim()) {
      alert('Please enter a comment');
      return;
    }

    try {
        const numPostId = parseInt(id!);
        const { data: commentData, error } = await neon.from('comments')
            .insert({
                post_id: numPostId,
                content: newComment.trim(),
                author_id: session.user.id,
                author_name: session.user.name || session.user.email
            })
            .select()
            .single();

        if (error) throw error;

        if (commentData) {
            const newCommentObj: Comment = {
                id: commentData.id.toString(),
                postId: commentData.post_id.toString(),
                content: commentData.content,
                author: commentData.author_name,
                authorId: commentData.author_id,
                upvotes: 0,
                downvotes: 0,
                createdAt: new Date(commentData.created_at),
                userVote: 0,
            };

            setComments([...comments, newCommentObj]);
            setNewComment('');
        }
    } catch (error) {
        console.error('Error submitting comment:', error);
    }
  };

  if (loading) {
    return <div className="loading">Loading post...</div>;
  }

  if (!post) {
      return (
        <div className="error-container">
            <p>Post not found</p>
            <button onClick={() => navigate('/')}>Go Back Home</button>
        </div>
      );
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
          <h2>{comments.length} Comments</h2>
          <form onSubmit={handleSubmitComment} className="comment-form">
            <textarea
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              placeholder={session?.user ? "What are your thoughts?" : "Please sign in to comment"}
              rows={4}
              disabled={!session?.user}
            />
            <button type="submit" className="submit-comment-button" disabled={!session?.user}>
              Comment
            </button>
          </form>
          <div className="comments-list">
            {comments.map((comment) => (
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
