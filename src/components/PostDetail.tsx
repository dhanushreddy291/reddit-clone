/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import type { Post, Comment } from '../types';
import { neon } from '../neon';

export default function PostDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [post, setPost] = useState<Post | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState('');
  const [loading, setLoading] = useState(true);
  const { data: session } = neon.auth.useSession();
  const currentUser = session?.user;

  useEffect(() => {
    const fetchPostAndComments = async () => {
      if (!id) return;
      setLoading(true);
      try {
        // Fetch post details
        const { data: postData, error: postError } = await neon
          .from('posts')
          .select('*, author:author_id(name), votes(vote_type, user_id)')
          .eq('id', id)
          .single();

        if (postError) throw postError;

        const upvotes = (postData.votes as any[])?.filter((v: any) => v.vote_type === 1).length || 0;
        const downvotes = (postData.votes as any[])?.filter((v: any) => v.vote_type === -1).length || 0;
        const userVote = (postData.votes as any[])?.find((v: any) => v.user_id === currentUser?.id)?.vote_type || 0;

        setPost({
          id: postData.id,
          title: postData.title,
          content: postData.content,
          author: (postData.author as any)?.name || 'Unknown',
          authorId: postData.author_id,
          upvotes,
          downvotes,
          createdAt: new Date(postData.created_at as string),
          userVote,
        });

        // Fetch comments
        const { data: commentsData, error: commentsError } = await neon
          .from('comments')
          .select('*, author:author_id(name), votes(vote_type, user_id)')
          .eq('post_id', id)
          .order('created_at', { ascending: true });

        if (commentsError) throw commentsError;

        const formattedComments: Comment[] = (commentsData || []).map((c: any) => {
          const cUpvotes = (c.votes as any[])?.filter((v: any) => v.vote_type === 1).length || 0;
          const cDownvotes = (c.votes as any[])?.filter((v: any) => v.vote_type === -1).length || 0;
          const cUserVote = (c.votes as any[])?.find((v: any) => v.user_id === currentUser?.id)?.vote_type || 0;

          return {
            id: c.id,
            postId: c.post_id,
            content: c.content,
            author: (c.author as any)?.name || 'Unknown',
            authorId: c.author_id,
            upvotes: cUpvotes,
            downvotes: cDownvotes,
            createdAt: new Date(c.created_at as string),
            userVote: cUserVote,
          };
        });

        setComments(formattedComments);
      } catch (error) {
        console.error('Error fetching post detail:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchPostAndComments();
  }, [id, currentUser?.id]);

  const refreshPostAndComments = async () => {
    if (!id) return;
    try {
      const { data: postData, error: postError } = await neon
        .from('posts')
        .select('*, author:author_id(name), votes(vote_type, user_id)')
        .eq('id', id)
        .single();

      if (postError) throw postError;

      const upvotes = (postData.votes as any[])?.filter((v: any) => v.vote_type === 1).length || 0;
      const downvotes = (postData.votes as any[])?.filter((v: any) => v.vote_type === -1).length || 0;
      const userVote = (postData.votes as any[])?.find((v: any) => v.user_id === currentUser?.id)?.vote_type || 0;

      setPost({
        id: postData.id,
        title: postData.title,
        content: postData.content,
        author: (postData.author as any)?.name || 'Unknown',
        authorId: postData.author_id,
        upvotes,
        downvotes,
        createdAt: new Date(postData.created_at as string),
        userVote,
      });

      const { data: commentsData, error: commentsError } = await neon
        .from('comments')
        .select('*, author:author_id(name), votes(vote_type, user_id)')
        .eq('post_id', id)
        .order('created_at', { ascending: true });

      if (commentsError) throw commentsError;

      const formattedComments: Comment[] = (commentsData || []).map((c: any) => {
        const cUpvotes = (c.votes as any[])?.filter((v: any) => v.vote_type === 1).length || 0;
        const cDownvotes = (c.votes as any[])?.filter((v: any) => v.vote_type === -1).length || 0;
        const cUserVote = (c.votes as any[])?.find((v: any) => v.user_id === currentUser?.id)?.vote_type || 0;

        return {
          id: c.id,
          postId: c.post_id,
          content: c.content,
          author: (c.author as any)?.name || 'Unknown',
          authorId: c.author_id,
          upvotes: cUpvotes,
          downvotes: cDownvotes,
          createdAt: new Date(c.created_at as string),
          userVote: cUserVote,
        };
      });

      setComments(formattedComments);
    } catch (error) {
      console.error('Error refreshing post detail:', error);
    }
  };

  const handleVote = async (voteType: 'up' | 'down') => {
    if (!currentUser || !post) {
      alert('Please sign in to vote');
      return;
    }

    const currentVote = post.userVote || 0;
    const voteChange = voteType === 'up' ? 1 : -1;
    const newVote = currentVote === voteChange ? 0 : voteChange;

    try {
      if (newVote === 0) {
        await neon.from('votes').delete().match({ post_id: post.id, user_id: currentUser.id });
      } else {
        await neon.from('votes').upsert({
          post_id: post.id,
          user_id: currentUser.id,
          vote_type: newVote
        });
      }
      refreshPostAndComments();
    } catch (error) {
      console.error('Error voting:', error);
    }
  };

  const handleCommentVote = async (commentId: string, voteType: 'up' | 'down') => {
    if (!currentUser) {
      alert('Please sign in to vote');
      return;
    }

    const comment = comments.find(c => c.id === commentId);
    if (!comment) return;

    const currentVote = comment.userVote || 0;
    const voteChange = voteType === 'up' ? 1 : -1;
    const newVote = currentVote === voteChange ? 0 : voteChange;

    try {
      if (newVote === 0) {
        await neon.from('votes').delete().match({ comment_id: commentId, user_id: currentUser.id });
      } else {
        await neon.from('votes').upsert({
          comment_id: commentId,
          user_id: currentUser.id,
          vote_type: newVote
        });
      }
      refreshPostAndComments();
    } catch (error) {
      console.error('Error voting on comment:', error);
    }
  };

  const handleSubmitComment = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!currentUser) {
      alert('Please sign in to comment');
      return;
    }

    if (!newComment.trim()) {
      alert('Please enter a comment');
      return;
    }

    try {
      const { error } = await neon.from('comments').insert({
        post_id: id,
        content: newComment.trim(),
        author_id: currentUser.id,
      });

      if (error) throw error;

      setNewComment('');
      refreshPostAndComments();
    } catch (error) {
      console.error('Error submitting comment:', error);
    }
  };

  if (loading || !post) {
    return <div className="loading">Loading post...</div>;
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
              placeholder="What are your thoughts?"
              rows={4}
            />
            <button type="submit" className="submit-comment-button">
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
