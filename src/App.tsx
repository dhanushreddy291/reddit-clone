import { Routes, Route } from 'react-router-dom';
import { SignedIn, RedirectToSignIn } from '@neondatabase/neon-js/auth/react/ui';
import PostList from './components/PostList';
import CreatePost from './components/CreatePost';
import PostDetail from './components/PostDetail';
import Navbar from './components/Navbar';
import './App.css';
import Account from './pages/Account';
import Auth from './pages/Auth';

function Layout() {
  return (
    <div className="app-container">
      <Navbar />
      <div className="main-content">
        <Routes>
          <Route path="/" element={<PostList />} />
          <Route path="/post/:id" element={<PostDetail />} />
          <Route path="/create-post" element={<CreatePost />} />
        </Routes>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/auth/:pathname" element={<Auth />} />
      <Route path="/account/:pathname" element={<Account />} />
      <Route
        path="/*"
        element={
          <>
            <SignedIn>
              <Layout />
            </SignedIn>
            <RedirectToSignIn />
          </>
        }
      />
    </Routes>
  );
}
