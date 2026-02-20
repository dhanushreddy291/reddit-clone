import { useState } from 'react';
import { Link } from 'react-router-dom';
import PostCard from './PostCard';
import type { Post } from '../types';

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

export default function PostList() {
  const [posts, setPosts] = useState<Post[]>(samplePosts);

  const handleVote = (postId: string, voteType: 'up' | 'down') => {
    setPosts((prevPosts) =>
      prevPosts.map((post) => {
        if (post.id !== postId) return post;

        const currentVote = post.userVote || 0;
        const voteChange = voteType === 'up' ? 1 : -1;
        const newVote = currentVote === voteChange ? 0 : voteChange;

        return {
          ...post,
          upvotes: post.upvotes + (newVote === 1 && currentVote !== 1 ? 1 : newVote === 0 && currentVote === 1 ? -1 : 0),
          downvotes: post.downvotes + (newVote === -1 && currentVote !== -1 ? 1 : newVote === 0 && currentVote === -1 ? -1 : 0),
          userVote: newVote,
        };
      })
    );
  };

  return (
    <div className="post-list-container">
      <div className="posts-header">
        <h1>Popular Posts</h1>
        <Link to="/create-post" className="create-post-button">
          + Create Post
        </Link>
      </div>
      <div className="posts-list">
        {posts.map((post) => (
          <PostCard key={post.id} post={post} onVote={handleVote} />
        ))}
      </div>
    </div>
  );
}
