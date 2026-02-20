import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import type { Post, Comment } from '../types';

export default function PostDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const author = localStorage.getItem('currentUser') || 'anonymous';
  const prevIdRef = useRef<string | undefined>(undefined);
  const [post, setPost] = useState<Post | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState('');

  useEffect(() => {
    if (id !== prevIdRef.current) {
      prevIdRef.current = id;
      
      const savedPosts = JSON.parse(localStorage.getItem('posts') || '[]');
      const foundPost = savedPosts.find((p: Post) => p.id === id) || getSamplePost(id);
      const sampleComments = getSampleComments(id || '');
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setPost(foundPost);
      setComments(sampleComments);
    }
  }, [id]);

  const handleVote = (voteType: 'up' | 'down') => {
    if (!post) return;
    
    const voteChange = voteType === 'up' ? 1 : -1;
    const currentVote = post.userVote || 0;
    const newVote = currentVote === voteChange ? 0 : voteChange;

    setPost({
      ...post,
      upvotes: post.upvotes + (newVote === 1 && currentVote !== 1 ? 1 : newVote === 0 && currentVote === 1 ? -1 : 0),
      downvotes: post.downvotes + (newVote === -1 && currentVote !== -1 ? 1 : newVote === 0 && currentVote === -1 ? -1 : 0),
      userVote: newVote,
    });
  };

  const handleCommentVote = (commentId: string, voteType: 'up' | 'down') => {
    setComments((prevComments) =>
      prevComments.map((comment) => {
        if (comment.id !== commentId) return comment;

        const voteChange = voteType === 'up' ? 1 : -1;
        const currentVote = comment.userVote || 0;
        const newVote = currentVote === voteChange ? 0 : voteChange;

        return {
          ...comment,
          upvotes: comment.upvotes + (newVote === 1 && currentVote !== 1 ? 1 : newVote === 0 && currentVote === 1 ? -1 : 0),
          downvotes: comment.downvotes + (newVote === -1 && currentVote !== -1 ? 1 : newVote === 0 && currentVote === -1 ? -1 : 0),
          userVote: newVote,
        };
      })
    );
  };

  const handleSubmitComment = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!newComment.trim()) {
      alert('Please enter a comment');
      return;
    }

    const newCommentObj: Comment = {
      id: Date.now().toString(),
      postId: id || '',
      content: newComment.trim(),
      author,
      authorId: author,
      upvotes: 0,
      downvotes: 0,
      createdAt: new Date(),
      userVote: 0,
    };

    setComments([...comments, newCommentObj]);
    setNewComment('');
  };

  if (!post) {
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

function getSamplePost(id?: string): Post {
  const samplePosts: Post[] = [
    {
      id: '1',
      title: 'Welcome to Reddit Clone!',
      content: 'This is a basic Reddit clone built with React and Neon Auth. You can create posts, vote, and leave comments.',
      author: 'admin',
      authorId: 'admin',
      upvotes: 42,
      downvotes: 3,
      createdAt: new Date('2026-02-18'),
      userVote: 0,
      commentCount: 15,
    },
    {
      id: '2',
      title: 'Just discovered this awesome new technology',
      content: 'Neon is a serverless Postgres platform that makes database management so much easier. Check it out!',
      author: 'tech_enthusiast',
      authorId: 'user1',
      upvotes: 156,
      downvotes: 12,
      createdAt: new Date('2026-02-19'),
      userVote: 0,
      commentCount: 24,
    },
    {
      id: '3',
      title: 'What are your favorite programming languages?',
      content: 'I love TypeScript for its type safety, but I also enjoy using Python for data science tasks. What about you?',
      author: 'developer123',
      authorId: 'user2',
      upvotes: 89,
      downvotes: 5,
      createdAt: new Date('2026-02-20'),
      userVote: 0,
      commentCount: 38,
    },
    {
      id: '4',
      title: 'Tips for learning web development',
      content: '1. Start with HTML, CSS, and JavaScript\n2. Learn a framework like React\n3. Build projects to practice\n4. Never stop learning!',
      author: 'web_master',
      authorId: 'user3',
      upvotes: 234,
      downvotes: 8,
      createdAt: new Date('2026-02-20'),
      userVote: 0,
      commentCount: 56,
    },
  ];
  return samplePosts.find(p => p.id === id) || samplePosts[0];
}

function getSampleComments(postId: string): Comment[] {
  const sampleComments: Comment[] = [
    {
      id: 'c1',
      postId: '1',
      content: 'This is awesome! Great work building this.',
      author: 'user1',
      authorId: 'user1',
      upvotes: 12,
      downvotes: 1,
      createdAt: new Date('2026-02-18T10:30:00'),
      userVote: 0,
    },
    {
      id: 'c2',
      postId: '1',
      content: 'Looking forward to seeing more features!',
      author: 'user2',
      authorId: 'user2',
      upvotes: 8,
      downvotes: 0,
      createdAt: new Date('2026-02-18T11:45:00'),
      userVote: 0,
    },
    {
      id: 'c3',
      postId: '2',
      content: 'I agree! Neon has been a game-changer for me too.',
      author: 'developer123',
      authorId: 'user3',
      upvotes: 23,
      downvotes: 2,
      createdAt: new Date('2026-02-19T09:00:00'),
      userVote: 0,
    },
    {
      id: 'c4',
      postId: '2',
      content: 'The branching feature is particularly useful for testing.',
      author: 'user4',
      authorId: 'user4',
      upvotes: 15,
      downvotes: 1,
      createdAt: new Date('2026-02-19T10:15:00'),
      userVote: 0,
    },
  ];
  return sampleComments.filter(c => c.postId === postId);
}
