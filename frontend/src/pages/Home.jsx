// frontend\src\pages\Home.jsx

import { Link } from "react-router-dom";
import "./Home.css";

export default function Home() {
  return (
    <div className="home-container">
      <div className="home-hero-card">
        <div className="home-logo-badge">
          <span>🎓 LiveQuiz+</span>
        </div>

        <h1 className="home-title">Welcome to LiveQuiz+</h1>
        <p className="home-subtitle">
          Create, host, and participate in real-time quizzes seamlessly
        </p>

        <div className="home-btn-group">
          <Link to="/login" className="home-btn-primary">
            Login
          </Link>
          <Link to="/register" className="home-btn-secondary">
            Register
          </Link>
        </div>
      </div>
    </div>
  );
}
