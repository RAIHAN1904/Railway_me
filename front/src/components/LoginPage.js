import React, { useState } from 'react';
import './LoginPage.css';
import { useNavigate } from 'react-router-dom';


export default function LoginPage() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({ identifier: '', password: '' });
  const [error, setError] = useState('');

  const handleChange = (e) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleRegisterClick = () => {
    navigate('/register');
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!formData.identifier || !formData.password) {
      setError('Please enter your email/phone and password');
      return;
    }

    try {
      const response = await fetch('http://localhost:8080/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier: formData.identifier,
          password: formData.password
        }),
      });

      const text = await response.text();

      if (!response.ok) {
        try {
          const errorJson = JSON.parse(text);
          setError(errorJson.message || errorJson.error || 'Login failed. Check your email/phone and password.');
        } catch (parseError) {
          setError(text || 'Login failed. Check your email/phone and password.');
        }
        return;
      }

      try {
        const responseData = JSON.parse(text); 
        const passengerId = responseData.user ? responseData.user.id : null;

        if (passengerId) {
            localStorage.setItem('passengerId', passengerId);
            console.log('Passenger ID stored:', passengerId);
        }

        setError(`Login Success! ID: ${passengerId || 'N/A'}`);

        setTimeout(() => {
          navigate('/');
        }, 1000);
      } catch (err) {
        setError(err);
      }
      
    } catch (err) {
      setError('Server error. Try again later.');
      console.error("Login fetch error:", err);
    }
  };

  return (
    // Add a new wrapper div for the railway theme
    <div className="railway-theme-wrapper">
      {/* Optional: Add a logo or iconic element */}
      {/* You'd replace 'train-icon.png' with your actual image path */}
      {/* <img src="/images/train-icon.png" alt="Train Icon" className="railway-logo" /> */}

      <div className="login-container">
        <h2>Welcome Aboard!</h2> {/* Changed title for theme */}
        <p className="subtitle">Login to Bangladesh Railway Ticketing</p> {/* New subtitle */}

        {error && <p className="error-message">{error}</p>} {/* Moved error message for better placement */}

        <form onSubmit={handleSubmit}>
          <div className="input-group"> {/* Added for better input styling */}
            <label htmlFor="identifier">Email or Phone Number</label>
            <input
              id="identifier"
              type="text"
              name="identifier"
              placeholder="e.g., you@example.com or 01XXXXXXXXX"
              value={formData.identifier}
              onChange={handleChange}
              required
            />
          </div>

          <div className="input-group"> {/* Added for better input styling */}
            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              name="password"
              placeholder="••••••••"
              value={formData.password}
              onChange={handleChange}
              required
            />
          </div>

          <button type="submit" className="login-button">Login</button>
        </form>

        <p className="register-text">
          Don't have an account?{' '}
          <button
            type="button"
            className="register-link" // Changed class name for better styling
            onClick={handleRegisterClick}
          >
            Register Now
          </button>
        </p>
      </div>
    </div>
  );
}