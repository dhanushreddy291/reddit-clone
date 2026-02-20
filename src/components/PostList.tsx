import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import PostCard from './PostCard';
import type { Post } from '../types';
import { neon } from '../neon';

export default function PostList() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const { data: session } = neon.auth.useSession();

  useEffect(() => {
    async function fetchPosts() {
      setLoading(true);
      try {
        const { data: postsData, error: postsError } = await neon
          .from('posts')
          .select('*')
          .order('created_at', { ascending: false });

        if (postsError) throw postsError;

        if (!postsData || postsData.length === 0) {
          setPosts([]);
          setLoading(false);
          return;
        }

        const postIds = postsData.map(p => p.id);

        // Fetch votes for these posts
        const { data: votesData } = await neon
          .from('post_votes')
          .select('*')
          .in('post_id', postIds);

        // Fetch comments to get counts
        const { data: commentsData } = await neon
          .from('comments')
          .select('post_id')
          .in('post_id', postIds);

        const mappedPosts: Post[] = postsData.map(p => {
          const postVotes = (votesData || []).filter(v => v.post_id === p.id);
          const upvotes = postVotes.filter(v => v.vote === 1).length;
          const downvotes = postVotes.filter(v => v.vote === -1).length;
          const userVote = session?.user ? (postVotes.find(v => v.user_id === session.user.id)?.vote || 0) : 0;
          const commentCount = (commentsData || []).filter(c => c.post_id === p.id).length;

          return {
            id: p.id.toString(),
            title: p.title,
            content: p.content,
            author: p.author_name,
            authorId: p.author_id,
            upvotes,
            downvotes,
            createdAt: new Date(p.created_at),
            userVote,
            commentCount,
          };
        });

        setPosts(mappedPosts);
      } catch (error) {
        console.error('Error fetching posts:', error);
      } finally {
        setLoading(false);
      }
    }

    fetchPosts();
  }, [session]);

  const handleVote = async (postId: string, voteType: 'up' | 'down') => {
    if (!session?.user) {
        // Handle unauthenticated - maybe redirect to sign in
        return;
    }

    const post = posts.find(p => p.id === postId);
    if (!post) return;

    const currentVote = post.userVote || 0;
    const voteChange = voteType === 'up' ? 1 : -1;
    const newVote = currentVote === voteChange ? 0 : voteChange;

    // Optimistic update
    setPosts(prev => prev.map(p => {
        if (p.id !== postId) return p;

        let newUpvotes = p.upvotes;
        let newDownvotes = p.downvotes;

        // Remove old vote
        if (currentVote === 1) newUpvotes--;
        if (currentVote === -1) newDownvotes--;

        // Add new vote
        if (newVote === 1) newUpvotes++;
        if (newVote === -1) newDownvotes++;

        return {
            ...p,
            upvotes: newUpvotes,
            downvotes: newDownvotes,
            userVote: newVote
        };
    }));

    try {
        const numPostId = parseInt(postId);
        if (newVote === 0) {
            await neon.from('post_votes')
                .delete()
                .eq('post_id', numPostId)
                .eq('user_id', session.user.id);
        } else {
            // Check if vote already exists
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
        console.error('Error voting:', error);
        // In a real app, we should revert the optimistic update here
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
          <div className="no-posts">
            <p>No posts yet. Be the first to share something!</p>
          </div>
        ) : (
          posts.map((post) => (
            <PostCard key={post.id} post={post} onVote={handleVote} />
          ))
        )}
      </div>
    </div>
  );
}
