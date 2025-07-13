import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './LoginPage.css';
const backend_url = process.env.REACT_APP_BACKEND_URL; 

export default function LoginPage() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({ identifier: '', password: '' });
  const [pwdPlaceholder, setPwdPlaceholder] = useState('');
  const [error, setError] = useState('');

  const handleChange = e => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));

    if (name === 'password') {
      setPwdPlaceholder('•'.repeat(value.length));
    }
  };

  const handleRegisterClick = () => navigate('/register');

  const handleSubmit = async e => {
    e.preventDefault();
    setError('');

    if (!formData.identifier || !formData.password) {
      setError('Please enter your email/phone and password');
      return;
    }

    try {
      const response = await fetch(`${backend_url}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });
      const text = await response.text();

      if (!response.ok) {
        let msg = 'Login failed. Check your credentials.';
        try {
          const errObj = JSON.parse(text);
          msg = errObj.message || errObj.error || msg;
        } catch {}
        setError(msg);
        return;
      }

      const data = JSON.parse(text);
      console.log(data);

      const token = data.token;
      if (token) {
        const payloadBase64 = token.split('.')[1];
        const payload = JSON.parse(atob(payloadBase64));

        localStorage.setItem('token', token);
        localStorage.setItem('passenger_id', payload.id);
        localStorage.setItem('username', payload.username);
        localStorage.setItem('email', payload.email);
        localStorage.setItem('phone', payload.phone);
        localStorage.setItem('isLoggedIn', JSON.stringify(true));
        localStorage.setItem('loginTimestamp', Date.now().toString());

        setError(`Login Success! ID: ${payload.id}`);
        navigate('/');
      } else {
        setError('No token returned from server');
      }

      // const passengerId = data.user?.id;
      // if (passengerId) {
      //   localStorage.setItem('passengerId', passengerId);
      //   localStorage.setItem('isLoggedIn', 'true');
      //   localStorage.setItem('loginTimestamp', Date.now().toString());
      // }
      // setError(`Login Success! ID: ${passengerId || 'N/A'}`);
      // setTimeout(() => navigate('/'), 1000);
    } catch {
      setError('Server error. Try again later.');
    }
  };

  return (
    <div className="login-container">
      <h2>Welcome Aboard!</h2>
      <p className="subtitle">Login to Bangladesh Railway Ticketing</p>

      {error && <p className="error-message">{error}</p>}

      <form onSubmit={handleSubmit}>
        <div className="input-group">
          <label htmlFor="identifier">Email or Phone Number</label>
          <input
            id="identifier"
            type="text"
            name="identifier"
            placeholder="you@example.com or 01XXXXXXXXX"
            value={formData.identifier}
            onChange={handleChange}
            required
          />
        </div>

        <div className="input-group">
          <label htmlFor="password">Password</label>
          <input
            id="password"
            type="password"
            name="password"
            placeholder={pwdPlaceholder}
            value={formData.password}
            onChange={handleChange}
            required
          />
        </div>

        <button type="submit" className="login-button">
          Login
        </button>
      </form>

      <p className="register-text">
        Don't have an account?{' '}
        <button
          type="button"
          className="register-link"
          onClick={handleRegisterClick}
        >
          Register Now
        </button>
      </p>
    </div>
  );
}
