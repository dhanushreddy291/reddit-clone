import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { neon } from '../neon';

export default function CreatePost() {
  const navigate = useNavigate();
  const { data: session } = neon.auth.useSession();
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!session?.user) {
        alert('Please sign in to post');
        return;
    }

    if (!title.trim() || !content.trim()) {
      alert('Please fill in both title and content');
      return;
    }

    setSubmitting(true);
    try {
        const { error } = await neon.from('posts').insert({
            title: title.trim(),
            content: content.trim(),
            author_id: session.user.id,
            author_name: session.user.name || session.user.email
        });

        if (error) throw error;

        navigate('/');
    } catch (error) {
        console.error('Error creating post:', error);
        alert('Failed to create post. Please try again.');
    } finally {
        setSubmitting(false);
    }
  };

  if (!session?.user) {
      return (
          <div className="create-post-container">
              <div className="create-post-card">
                  <h1>Please sign in to create a post</h1>
                  <button onClick={() => navigate('/')}>Go Back</button>
              </div>
          </div>
      );
  }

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
              disabled={submitting}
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
              disabled={submitting}
            />
          </div>
          <div className="form-actions">
            <button type="button" onClick={() => navigate('/')} className="cancel-button" disabled={submitting}>
              Cancel
            </button>
            <button type="submit" className="submit-button" disabled={submitting}>
              {submitting ? 'Posting...' : 'Post'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
