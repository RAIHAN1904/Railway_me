import React, { useState, useEffect, useRef } from 'react';
import './RegisterPage.css';
import { useNavigate } from 'react-router-dom';


export default function RegisterPage({ onBack }) {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: ''
  });

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const passwordRef = useRef(null);
  const confirmPasswordRef = useRef(null);

  useEffect(() => {
    if (
      formData.password &&
      formData.confirmPassword &&
      formData.password !== formData.confirmPassword
    ) {
      confirmPasswordRef.current.setCustomValidity('Passwords do not match');
      setError('Passwords do not match');
    } else {
      confirmPasswordRef.current.setCustomValidity('');
      if (error === 'Passwords do not match') {
        setError('');
      }
    }
  }, [formData.password, formData.confirmPassword, error]);

  const handleChange = (e) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    setSuccess('');
    if (e.target.name !== 'password' && e.target.name !== 'confirmPassword') {
      setError('');
    }
  };

  const handleLoginClick = () => {
    navigate('/login');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match');
      setSuccess('');
      return;
    }

    if (!e.target.checkValidity()) {
      const firstInvalid = e.target.querySelector(':invalid');
      setError(
        firstInvalid?.validationMessage || 'Please fill out all required fields correctly.'
      );
      setSuccess('');
      return;
    }

    setIsSubmitting(true);
    setError('');
    setSuccess('');

    try {
      const res = await fetch('http://localhost:8080/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          firstName: formData.firstName,
          lastName: formData.lastName,
          email: formData.email,
          phone: formData.phone,
          password: formData.password
        }),
      });

      if (!res.ok) {
        const errorText = await res.text();
        try {
          const errorJson = JSON.parse(errorText);
          setError(errorJson.message);
        } catch {
          setError("Something went wrong, please try again later");
        }
        return;
      }

      setSuccess('Registration successful! Please confirm your email :)');
      setFormData({
        firstName: '',
        lastName: '',
        email: '',
        phone: '',
        password: '',
        confirmPassword: ''
      });

      setTimeout(() => {
        navigate('/'); // Navigate to home page
      }, 1000);
    } catch (err) {
      setError(err.message || 'Something went wrong');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="register-container">
      <h2>Create Your Account</h2>
      <p className="subtitle">Register to Bangladesh Railway!</p>

      {(error || success) && (
        <div
          className={`message-box ${success ? 'message-success' : 'message-error'}`}
          role="alert"
        >
          <span>{error || success}</span>
          <button
            className="message-close-btn"
            aria-label="Close message"
            onClick={() => {
              setError('');
              setSuccess('');
            }}
          >
            ×
          </button>
        </div>
      )}

      <form className="space-y-6" onSubmit={handleSubmit} noValidate>
        <div>
          <label htmlFor="firstName">First Name</label>
          <input
            id="firstName"
            name="firstName"
            type="text"
            placeholder="John"
            required
            value={formData.firstName}
            onChange={handleChange}
          />
        </div>

        <div>
          <label htmlFor="lastName">Last Name</label>
          <input
            id="lastName"
            name="lastName"
            type="text"
            placeholder="Doe"
            required
            value={formData.lastName}
            onChange={handleChange}
          />
        </div>

        <div>
          <label htmlFor="email">Email Address</label>
          <input
            id="email"
            name="email"
            type="email"
            placeholder="you@example.com"
            required
            value={formData.email}
            onChange={handleChange}
          />
        </div>

        <div>
          <label htmlFor="phone">Phone Number</label>
          <input
            id="phone"
            name="phone"
            type="tel"
            placeholder="01XXXXXXXXX"
            required
            pattern="01[0-9]{9}"
            value={formData.phone}
            onChange={handleChange}
          />
        </div>

        <div>
          <label htmlFor="password">Password</label>
          <input
            id="password"
            name="password"
            type="password"
            placeholder="••••••••"
            required
            ref={passwordRef}
            value={formData.password}
            onChange={handleChange}
          />
        </div>

        <div>
          <label htmlFor="confirmPassword">Confirm Password</label>
          <input
            id="confirmPassword"
            name="confirmPassword"
            type="password"
            placeholder="••••••••"
            required
            ref={confirmPasswordRef}
            value={formData.confirmPassword}
            onChange={handleChange}
          />
        </div>

        <div>
          <button type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Registering...' : 'Register'}
          </button>
        </div>
      </form>

      <p className="back-link">
        Already have an account?{' '}
        <button onClick={handleLoginClick} type="button">
          Log in here
        </button>
      </p>
    </div>
  );
}
