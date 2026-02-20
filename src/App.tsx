import { Routes, Route } from 'react-router-dom';
import { SignedIn, RedirectToSignIn } from '@neondatabase/neon-js/auth/react';
import PostList from './components/PostList';
import CreatePost from './components/CreatePost';
import PostDetail from './components/PostDetail';
import Navbar from './components/Navbar';
import './App.css';
import Account from './pages/Account';
import Auth from './pages/Auth';

function Home() {
  return (
    <div className="app-container">
      <SignedIn>
        <Navbar />
        <PostList />
      </SignedIn>
      <RedirectToSignIn />
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/post/:id" element={<PostDetail />} />
      <Route path="/create-post" element={<CreatePost />} />
      <Route path="/auth/:pathname" element={<Auth />} />
      <Route path="/account/:pathname" element={<Account />} />
    </Routes>
  );
}
