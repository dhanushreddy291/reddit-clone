import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { db } from '../neon';
import { posts, users } from '../db/schema';
import { authClient } from '../auth';

export default function CreatePost() {
  const navigate = useNavigate();
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!title.trim() || !content.trim()) {
      alert('Please fill in both title and content');
      return;
    }

    setIsSubmitting(true);

    try {
      const { data } = await authClient.getSession();
      const user = data?.user;
      if (!user) {
        throw new Error('User not found');
      }

      // Ensure user exists in public.users
      await db.insert(users).values({
        id: user.id,
        name: user.name || 'Anonymous',
        email: user.email || '',
      }).onConflictDoNothing();

      // Create post
      await db.insert(posts).values({
        title: title.trim(),
        content: content.trim(),
        authorId: user.id,
      });

      navigate('/');
    } catch (error) {
      console.error('Error creating post:', error);
      alert('Failed to create post. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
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
              disabled={isSubmitting}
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
              disabled={isSubmitting}
            />
          </div>
          <div className="form-actions">
            <button type="button" onClick={() => navigate('/')} className="cancel-button" disabled={isSubmitting}>
              Cancel
            </button>
            <button type="submit" className="submit-button" disabled={isSubmitting}>
              {isSubmitting ? 'Posting...' : 'Post'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
