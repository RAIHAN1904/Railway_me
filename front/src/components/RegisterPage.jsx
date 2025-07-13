import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import './RegisterPage.css';


export default function RegisterPage({ onBack }) {
  const navigate = useNavigate();
  const getMaxBirthDate = () => {
    const today = new Date();
    today.setDate(today.getDate() - 1); 
    return today.toISOString().split('T')[0];
  };

  // State for form data
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    dateOfBirth: '',
    identificationNumber: '',
    address: '',
    city: '',
    postalCode: '',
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
      confirmPasswordRef.current?.setCustomValidity('Passwords do not match');
      setError('Passwords do not match'); // Set custom error message
    } else {
      confirmPasswordRef.current?.setCustomValidity(''); // Clear custom validity
      if (error === 'Passwords do not match') {
        setError(''); 
      }
    }
  }, [formData.password, formData.confirmPassword, error]);
  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === 'dateOfBirth') {
      const dob = new Date(value);
      const today = new Date();
      let age = today.getFullYear() - dob.getFullYear();
      const m = today.getMonth() - dob.getMonth();
      const d = today.getDate() - dob.getDate();

      if (m < 0 || (m === 0 && d < 0)) {
        age--;
      }

      if (age < 15) {
        setError('You must be at least 15 years old to register.');
        setSuccess(''); // Clear any success message
        setFormData((prev) => ({ ...prev, [name]: '' })); // Clear the invalid date
        return; // Prevent state update with invalid date
      } else {
        if (error === 'You must be at least 15 years old to register.') {
          setError('');
        }
      }
    }

    setFormData((prev) => ({ ...prev, [name]: value }));
    setSuccess(''); // Clear success message on any input change
    if (name !== 'password' && name !== 'confirmPassword') {
      setError('');
    }
  };

  const handleLoginClick = () => {
    navigate('/login');
  };

  const handleSubmit = async (e) => {
    e.preventDefault(); // Prevent default form submission

    // Check for password mismatch before further validation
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

    setIsSubmitting(true); // Set submitting state
    setError(''); // Clear previous errors
    setSuccess(''); // Clear previous success messages

    try {
      const res = await new Promise(resolve => setTimeout(() => {
        resolve({
          ok: true,
          json: () => Promise.resolve({ message: 'Registration successful!' }),
          text: () => Promise.resolve('Registration successful!')
        });
      }, 1500));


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
        dateOfBirth: '',
        identificationNumber: '',
        address: '',
        city: '',
        postalCode: '',
        password: '',
        confirmPassword: ''
      });

      setTimeout(() => {
        console.log('Navigating to home page...');
      }, 1000);
    } catch (err) {
      setError(err.message || 'Something went wrong');
    } finally {
      setIsSubmitting(false); // Reset submitting state
    }
  };

  return (
    <>
      <div className="register-container">
        {/* Form wrapper with shadow and rounded corners */}
        <div className="form-wrapper">
          {/* Header section */}
          <div className="header">
            <h2 className="title">Create Your Account</h2>
            <p className="subtitle">Join Bangladesh Railway today!</p>
          </div>

          {/* Message box for errors or success */}
          {(error || success) && (
            <div
              className={`message-box ${success ? 'message-success' : 'message-error'}`}
              role="alert"
            >
              <span className="message-text">{error || success}</span>
              <button
                className="message-close-btn"
                aria-label="Close message"
                onClick={() => {
                  setError('');
                  setSuccess('');
                }}
              >
                &times;
              </button>
            </div>
          )}

          {/* Registration Form */}
          <form className="register-form" onSubmit={handleSubmit} noValidate>
            {/* Form rows for responsive layout */}
            <div className="form-row">
              {/* First Name Input */}
              <div className="input-group">
                <label htmlFor="firstName" className="form-label">First Name</label>
                <input
                  id="firstName"
                  name="firstName"
                  type="text"
                  placeholder="John"
                  required
                  value={formData.firstName}
                  onChange={handleChange}
                  className="form-input"
                />
              </div>

              {/* Last Name Input */}
              <div className="input-group">
                <label htmlFor="lastName" className="form-label">Last Name</label>
                <input
                  id="lastName"
                  name="lastName"
                  type="text"
                  placeholder="Doe"
                  required
                  value={formData.lastName}
                  onChange={handleChange}
                  className="form-input"
                />
              </div>
            </div>

            <div className="form-row">
              {/* Email Address Input */}
              <div className="input-group">
                <label htmlFor="email" className="form-label">Email Address</label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  placeholder="you@example.com"
                  required
                  value={formData.email}
                  onChange={handleChange}
                  className="form-input"
                />
              </div>

              {/* Phone Number Input */}
              <div className="input-group">
                <label htmlFor="phone" className="form-label">Phone Number</label>
                <input
                  id="phone"
                  name="phone"
                  type="tel"
                  placeholder="01XXXXXXXXX"
                  required
                  pattern="01[0-9]{9}"
                  value={formData.phone}
                  onChange={handleChange}
                  className="form-input"
                />
              </div>
            </div>

            <div className="form-row">
              {/* Date of Birth Input */}
              <div className="input-group">
                <label htmlFor="dateOfBirth" className="form-label">Date of Birth</label>
                <input
                  id="dateOfBirth"
                  name="dateOfBirth"
                  type="date"
                  required
                  max={getMaxBirthDate()}
                  value={formData.dateOfBirth}
                  onChange={handleChange}
                  className="form-input"
                />
              </div>

              {/* NID Number Input */}
              <div className="input-group">
                <label htmlFor="identificationNumber" className="form-label">NID Number</label>
                <input
                  id="identificationNumber"
                  name="identificationNumber"
                  type="text"
                  placeholder="National ID Number (10-17 digits)"
                  required
                  pattern="[0-9]{10,17}"
                  value={formData.identificationNumber}
                  onChange={handleChange}
                  className="form-input"
                />
              </div>
            </div>

            {/* Address Textarea (full width) */}
            <div className="input-group full-width">
              <label htmlFor="address" className="form-label">Address</label>
              <textarea
                id="address"
                name="address"
                placeholder="Enter your full address"
                required
                value={formData.address}
                onChange={handleChange}
                rows="3" // Adjust rows for better appearance
                className="form-textarea"
              />
            </div>

            <div className="form-row">
              {/* City Input */}
              <div className="input-group">
                <label htmlFor="city" className="form-label">City</label>
                <input
                  id="city"
                  name="city"
                  type="text"
                  placeholder="Dhaka"
                  required
                  value={formData.city}
                  onChange={handleChange}
                  className="form-input"
                />
              </div>

              {/* Postal Code Input */}
              <div className="input-group">
                <label htmlFor="postalCode" className="form-label">Postal Code</label>
                <input
                  id="postalCode"
                  name="postalCode"
                  type="text"
                  placeholder="1000"
                  required
                  pattern="[0-9]{4}"
                  value={formData.postalCode}
                  onChange={handleChange}
                  className="form-input"
                />
              </div>
            </div>

            <div className="form-row">
              {/* Password Input */}
              <div className="input-group">
                <label htmlFor="password" className="form-label">Password</label>
                <input
                  id="password"
                  name="password"
                  type="password"
                  placeholder="••••••••"
                  required
                  ref={passwordRef}
                  value={formData.password}
                  onChange={handleChange}
                  className="form-input"
                />
              </div>

              {/* Confirm Password Input */}
              <div className="input-group">
                <label htmlFor="confirmPassword" className="form-label">Confirm Password</label>
                <input
                  id="confirmPassword"
                  name="confirmPassword"
                  type="password"
                  placeholder="••••••••"
                  required
                  ref={confirmPasswordRef}
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  className="form-input"
                />
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isSubmitting}
              className={`submit-btn ${isSubmitting ? 'submitting' : ''}`}
            >
              {isSubmitting ? 'Creating Account...' : 'Create Account'}
            </button>
          </form>

          {/* Back to Login Link */}
          <p className="back-link">
            Already have an account?{' '}
            <button
              onClick={handleLoginClick}
              type="button"
              className="link-btn"
            >
              Log in here
            </button>
          </p>
        </div>
      </div>
    </>
  );
}
