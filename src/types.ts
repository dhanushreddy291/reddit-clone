export interface Post {
  id: string;
  title: string;
  content: string;
  author: string;
  authorId: string;
  upvotes: number;
  downvotes: number;
  createdAt: Date;
  userVote?: number;
  commentCount?: number;
}

export interface Comment {
  id: string;
  postId: string;
  content: string;
  author: string;
  authorId: string;
  upvotes: number;
  downvotes: number;
  createdAt: Date;
  userVote?: number;
}
