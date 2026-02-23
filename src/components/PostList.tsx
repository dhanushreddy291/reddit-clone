/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import PostCard from './PostCard';
import type { Post } from '../types';
import { neon } from '../neon';

export default function PostList() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const { data: session } = neon.auth.useSession();
  const currentUser = session?.user;

  useEffect(() => {
    const fetchPosts = async () => {
      setLoading(true);
      try {
        // Fetch posts with author name and counts
        // Note: Data API join syntax might vary, using a common PostgREST-like approach
        const { data: postsData, error: postsError } = await neon
          .from('posts')
          .select(`
            *,
            author:author_id(name),
            comments(id),
            votes(vote_type, user_id)
          `)
          .order('created_at', { ascending: false });

        if (postsError) throw postsError;

        const formattedPosts: Post[] = (postsData || []).map((p: any) => {
          const upvotes = (p.votes as any[])?.filter((v: any) => v.vote_type === 1).length || 0;
          const downvotes = (p.votes as any[])?.filter((v: any) => v.vote_type === -1).length || 0;
          const userVote = (p.votes as any[])?.find((v: any) => v.user_id === currentUser?.id)?.vote_type || 0;

          return {
            id: p.id,
            title: p.title,
            content: p.content,
            author: p.author?.name || 'Unknown',
            authorId: p.author_id,
            upvotes,
            downvotes,
            createdAt: new Date(p.created_at),
            userVote,
            commentCount: p.comments?.length || 0,
          };
        });

        setPosts(formattedPosts);
      } catch (error) {
        console.error('Error fetching posts:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchPosts();
  }, [currentUser?.id]);

  const refreshPosts = async () => {
    try {
      const { data: postsData, error: postsError } = await neon
        .from('posts')
        .select(`
          *,
          author:author_id(name),
          comments(id),
          votes(vote_type, user_id)
        `)
        .order('created_at', { ascending: false });

      if (postsError) throw postsError;

      const formattedPosts: Post[] = (postsData || []).map((p: any) => {
        const upvotes = (p.votes as any[])?.filter((v: any) => v.vote_type === 1).length || 0;
        const downvotes = (p.votes as any[])?.filter((v: any) => v.vote_type === -1).length || 0;
        const userVote = (p.votes as any[])?.find((v: any) => v.user_id === currentUser?.id)?.vote_type || 0;

        return {
          id: p.id,
          title: p.title,
          content: p.content,
          author: p.author?.name || 'Unknown',
          authorId: p.author_id,
          upvotes,
          downvotes,
          createdAt: new Date(p.created_at),
          userVote,
          commentCount: p.comments?.length || 0,
        };
      });

      setPosts(formattedPosts);
    } catch (error) {
      console.error('Error refreshing posts:', error);
    }
  };

  const handleVote = async (postId: string, voteType: 'up' | 'down') => {
    if (!currentUser) {
      alert('Please sign in to vote');
      return;
    }

    const post = posts.find(p => p.id === postId);
    if (!post) return;

    const currentVote = post.userVote || 0;
    const voteChange = voteType === 'up' ? 1 : -1;
    const newVote = currentVote === voteChange ? 0 : voteChange;

    try {
      if (newVote === 0) {
        // Remove vote
        await neon.from('votes').delete().match({ post_id: postId, user_id: currentUser.id });
      } else {
        // Upsert vote
        await neon.from('votes').upsert({
          post_id: postId,
          user_id: currentUser.id,
          vote_type: newVote
        });
      }
      // Refresh posts to get updated counts
      refreshPosts();
    } catch (error) {
      console.error('Error voting:', error);
    }
  };

  if (loading) {
    return <div className="loading">Loading posts...</div>;
  }

  return (
    <div className="post-list-container">
      <div className="posts-header">
        <h1>Popular Posts</h1>
        <Link to="/create-post" className="create-post-button">
          + Create Post
        </Link>
      </div>
      <div className="posts-list">
        {posts.length === 0 ? (
          <p className="no-posts">No posts yet. Be the first to create one!</p>
        ) : (
          posts.map((post) => (
            <PostCard key={post.id} post={post} onVote={handleVote} />
          ))
        )}
      </div>
    </div>
  );
}
