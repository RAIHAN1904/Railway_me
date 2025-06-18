import React, { useState } from 'react';
import Home from './Home';
import './LoginPage.css';

export default function LoginPage({ onRegisterClick }) {
  const [formData, setFormData] = useState({ username: '', password: '' });
  const [error, setError] = useState('');
  const [loggedIn, setLoggedIn] = useState(false);

  const handleChange = (e) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!formData.username || !formData.password) {
      setError('Please enter username and password');
      return;
    }

    try {
      // const response = await fetch('http://localhost:8090/login', {
      //   method: 'POST',
      //   headers: { 'Content-Type': 'application/json' },
      //   body: JSON.stringify({
      //     username: formData.username,
      //     password: formData.password
      //   }),
      // });

      // const text = await response.text();

      // if (!response.ok) {
        // setError(text || 'Login failed. Check username and password.');
        // return;
      // }

      setLoggedIn(true);
    } catch (err) {
      setError('Server error. Try again later.');
    }
  };

  if (loggedIn) {
    return <Home />;
  }

  return (
    <div className="login-container">
      <h2>Login</h2>
      <form onSubmit={handleSubmit}>
        <input
          type="text"
          name="username"
          placeholder="Username"
          value={formData.username}
          onChange={handleChange}
        />
        <input
          type="password"
          name="password"
          placeholder="Password"
          value={formData.password}
          onChange={handleChange}
        />
        {error && <p className="error-message">{error}</p>}
        <button type="submit">Login</button>
      </form>
      <button
        type="button"
        className="register-button"
        onClick={onRegisterClick}
      >
        Register
      </button>
    </div>
  );
}
