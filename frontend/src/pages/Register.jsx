// frontend\src\pages\Register.jsx

import { useState } from "react";
import axios from "axios";
import { Link } from "react-router-dom";
import "./Register.css";

export default function Register() {
  const [form, setForm] = useState({
    username: "",
    password: "",
    role: ""
  });
  const [message, setMessage] = useState({ text: "", type: "" });
  const [showPassword, setShowPassword] = useState(false);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    // Clear message when user starts typing
    if (message.text) setMessage({ text: "", type: "" });
  };

  const handleRoleSelect = (role) => {
    setForm({ ...form, role });
    // Clear message when user selects role
    if (message.text) setMessage({ text: "", type: "" });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      await axios.post("http://localhost:5000/api/auth/register", form);
      setMessage({ text: "Registration Successful !! You can Log in", type: "success" });
      // Clear form fields after successful registration
      setForm({ username: "", password: "", role: "" });
    } catch (err) {
      console.log("Register Error is " + err);
      setMessage({ text: "Error: " + (err.response?.data?.message || "Registration failed"), type: "error" });
      // Clear form fields on error
      setForm({ username: "", password: "", role: "" });
    }
  };

  return (
    <div className="register-container">
      <form onSubmit={handleSubmit} className="register-card">
        <div className="register-header">
          <h2 className="register-title">Join LiveQuiz+</h2>
          <p className="register-subtitle">Create your free account</p>
        </div>

        <div className="register-form-group">
          <label className="register-label">Username</label>
          <input
            type="text"
            name="username"
            value={form.username}
            placeholder="Choose a username"
            className="register-input"
            onChange={handleChange}
            required
          />
        </div>

        <div className="register-form-group">
          <label className="register-label">Password</label>
          <div className="register-password-wrapper">
            <input
              type={showPassword ? "text" : "password"}
              name="password"
              value={form.password}
              placeholder="Create a password"
              className="register-input register-password-input"
              onChange={handleChange}
              required
            />
            <button
              type="button"
              className="register-password-toggle"
              onClick={() => setShowPassword(!showPassword)}
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? (
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                  <line x1="1" y1="1" x2="23" y2="23" />
                </svg>
              ) : (
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                  <circle cx="12" cy="12" r="3" />
                </svg>
              )}
            </button>
          </div>
        </div>

        <div className="register-form-group">
          <label className="register-label">Select your role</label>
          <div className="register-role-cards">
            <div
              className={`register-role-card ${form.role === "student" ? "active" : ""}`}
              onClick={() => handleRoleSelect("student")}
            >
              <div className="register-role-icon">🎓</div>
              <div className="register-role-name">Student</div>
            </div>
            <div
              className={`register-role-card ${form.role === "teacher" ? "active" : ""}`}
              onClick={() => handleRoleSelect("teacher")}
            >
              <div className="register-role-icon">👨‍🏫</div>
              <div className="register-role-name">Teacher</div>
            </div>
          </div>
        </div>

        <button type="submit" className="register-btn">
          Create Account
        </button>

        {message.text && (
          <p className={`register-message ${message.type === "success" ? "register-message-success" : "register-message-error"}`}>
            {message.text}
          </p>
        )}

        <p className="register-footer">
          Already have an account?{" "}
          <Link to="/login">Log in</Link>
        </p>
      </form>
    </div>
  );
}

