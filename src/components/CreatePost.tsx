import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { neon } from '../lib/neon';
import { db } from '../lib/db';
import { posts } from '../db/schema';

export default function CreatePost() {
  const navigate = useNavigate();
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const { data: session, isPending } = neon.auth.useSession();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!session?.user) {
      alert('You must be signed in to create a post');
      return;
    }

    if (!title.trim() || !content.trim()) {
      alert('Please fill in both title and content');
      return;
    }

    try {
      await db.insert(posts).values({
        title: title.trim(),
        content: content.trim(),
        authorId: session.user.id,
      });

      navigate('/');
    } catch (error) {
      console.error('Failed to create post:', error);
      alert('Failed to create post. Please try again.');
    }
  };

  if (isPending) return <div>Loading...</div>;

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
