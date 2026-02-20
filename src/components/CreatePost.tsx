import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { Post } from '../types';

export default function CreatePost() {
  const navigate = useNavigate();
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const author = localStorage.getItem('currentUser') || 'anonymous';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!title.trim() || !content.trim()) {
      alert('Please fill in both title and content');
      return;
    }

    const newPost: Post = {
      id: Date.now().toString(),
      title: title.trim(),
      content: content.trim(),
      author,
      authorId: author,
      upvotes: 0,
      downvotes: 0,
      createdAt: new Date(),
      userVote: 0,
    };

    const existingPosts = JSON.parse(localStorage.getItem('posts') || '[]');
    localStorage.setItem('posts', JSON.stringify([newPost, ...existingPosts]));

    navigate('/');
  };

  return (
    <div className="create-post-container">
      <div className="create-post-card">
        <h1>Create a Post</h1>
        <form onSubmit={handleSubmit} className="create-post-form">
          <div className="form-group">
            <label htmlFor="title">Title</label>
            <input
              type="text"
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Enter a title..."
              maxLength={300}
              required
            />
          </div>
          <div className="form-group">
            <label htmlFor="content">Content</label>
            <textarea
              id="content"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="What's on your mind?"
              rows={10}
              required
            />
          </div>
          <div className="form-actions">
            <button type="button" onClick={() => navigate('/')} className="cancel-button">
              Cancel
            </button>
            <button type="submit" className="submit-button">
              Post
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
