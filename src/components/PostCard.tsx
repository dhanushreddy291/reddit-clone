import { Link } from 'react-router-dom';
import type { Post } from '../types';

interface PostCardProps {
  post: Post;
  onVote: (postId: string, voteType: 'up' | 'down') => void;
}

export default function PostCard({ post, onVote }: PostCardProps) {
  const handleVote = (e: React.MouseEvent, voteType: 'up' | 'down') => {
    e.preventDefault();
    onVote(post.id, voteType);
  };

  return (
    <Link to={`/post/${post.id}`} className="post-card-link">
      <div className="post-card">
        <div className="vote-section">
          <button
            className={`vote-button upvote ${post.userVote === 1 ? 'active' : ''}`}
            onClick={(e) => handleVote(e, 'up')}
            title="Upvote"
          >
            ▲
          </button>
          <span className="vote-count">{post.upvotes - post.downvotes}</span>
          <button
            className={`vote-button downvote ${post.userVote === -1 ? 'active' : ''}`}
            onClick={(e) => handleVote(e, 'down')}
            title="Downvote"
          >
            ▼
          </button>
        </div>
        <div className="post-content">
          <div className="post-meta">
            <span className="post-author">Posted by u/{post.author}</span>
            <span className="post-date">
              {new Date(post.createdAt).toLocaleDateString()}
            </span>
          </div>
          <h2 className="post-title">{post.title}</h2>
          <p className="post-text">{post.content}</p>
          <div className="post-footer">
            <span className="post-comments">💬 {post.commentCount || 0} comments</span>
          </div>
        </div>
      </div>
    </Link>
  );
}
