import { Link } from 'react-router-dom';
import { UserButton } from '@neondatabase/neon-js/auth/react';

export default function Navbar() {
  return (
    <nav className="navbar">
      <Link to="/" className="nav-logo">
        📱 Reddit Clone
      </Link>
      <div className="nav-links">
        <Link to="/create-post" className="nav-link">
          Create Post
        </Link>
        <div className="user-button">
          <UserButton size="icon" />
        </div>
      </div>
    </nav>
  );
}
