import React, { useState, useEffect } from 'react';
import { ArrowLeft, Eye, EyeOff, Check, X, Home } from 'lucide-react'; // Removed User icon
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import './UpdatePassword.css'; 

const backend_url = process.env.REACT_APP_BACKEND_URL;

const UpdatePassword = () => {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [touched, setTouched] = useState({});
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState(''); 
  const [isLoading, setIsLoading] = useState(false);

  const navigate = useNavigate();

  useEffect(() => {
    if (message) {
      const timer = setTimeout(() => {
        setMessage('');
        setMessageType('');
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [message]);

  const getPasswordStrength = (password) => {
    if (!password) return { strength: 0, text: '', className: '' };

    let strength = 0;
    if (password.length >= 8) strength++;
    if (/[a-z]/.test(password)) strength++;
    if (/[A-Z]/.test(password)) strength++;
    if (/[0-9]/.test(password)) strength++;
    if (/[^A-Za-z0-9]/.test(password)) strength++;

    if (strength <= 2) return { strength: 33, text: 'Weak', className: 'weak' };
    if (strength <= 4) return { strength: 66, text: 'Medium', className: 'medium' };
    return { strength: 100, text: 'Strong', className: 'strong' };
  };

  const validateForm = () => {
    const errors = {};

    if (!currentPassword.trim()) {
      errors.currentPassword = 'Current password is required';
    }

    if (!newPassword.trim()) {
      errors.newPassword = 'New password is required';
    }

    if (!confirmPassword.trim()) {
      errors.confirmPassword = 'Please confirm your password';
    } else if (newPassword !== confirmPassword) {
      errors.confirmPassword = 'Passwords do not match';
    }

    return errors;
  };

  const handleSubmit = async () => {
    setTouched({ currentPassword: true, newPassword: true, confirmPassword: true });
    setMessage('');
    setMessageType('');
    setIsLoading(true);

    const errors = validateForm();
    if (Object.keys(errors).length > 0) {
      setIsLoading(false);
      return;
    }

    const token = localStorage.getItem('token');
    if (!token) {
      setMessage('You are not logged in. Please log in to update your password.');
      setMessageType('error');
      setIsLoading(false);
      navigate('/login');
      return;
    }

    try {
      const response = await axios.post(`${backend_url}/profile/update-password`, {
        currentPassword: currentPassword,
        password: confirmPassword
      }, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      if (response.data.status) {
        setMessage('Password updated successfully!');
        setMessageType('success');
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
        setTouched({});
      } else {
        setMessage(response.data.message || 'Failed to update password. Please try again.');
        setMessageType('error');
      }
    } catch (err) {
      console.error("Password update error:", err);
      if (axios.isAxiosError(err)) {
        if (err.response) {
          if (err.response.status === 401 || err.response.status === 403) {
            setMessage(`Session expired or unauthorized: ${err.response.data.message || "Please log in again."}`);
            setMessageType('error');
            navigate('/login');
          } else if (err.response.status === 400) {
            setMessage(err.response.data.message || 'Invalid current password or request.');
            setMessageType('error');
          } else {
            setMessage(`Server error (${err.response.status}): ${err.response.data.message || 'Failed to update password.'}`);
            setMessageType('error');
          }
        } else if (err.request) {
          setMessage('No response from server. Check your network or backend.');
          setMessageType('error');
        } else {
          setMessage('An unexpected error occurred: ' + err.message);
          setMessageType('error');
        }
      } else {
        setMessage('An unknown error occurred.');
        setMessageType('error');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoBack = () => {
    navigate(-1);
  };

  const handleGoHome = () => {
    navigate('/home'); // Navigate to the home page
  };

  const errors = validateForm();
  const passwordStrength = getPasswordStrength(newPassword);

  return (
    <div className="password-update-container">
      <div className="password-update-card">
        {/* Header */}
        <div className="password-update-header">
          <div className="password-update-header-content">
            <button className="password-update-back-button" onClick={handleGoBack}>
              <ArrowLeft size={20} color="white" />
            </button>
            <h1 className="password-update-header-title">Update Password</h1>
            {/* New Home Button - Profile button removed */}
            <div className="password-update-nav-buttons">
              <button className="password-update-home-button" onClick={handleGoHome} title="Go to Home">
                <Home size={20} color="white" />
              </button>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="password-update-content">
          <div className="password-update-title-section">
            <h2 className="password-update-title">Set New Password</h2>
            <p className="password-update-subtitle">Choose a unique password to protect your account</p>
          </div>

          {message && (
            <div className={`password-update-message-box ${messageType}`}>
              {messageType === 'success' ? <Check size={20} color="white" /> : <X size={20} color="white" />}
              <span>{message}</span>
            </div>
          )}

          <div className="password-update-form-container">
            {/* Current Password */}
            <div className="password-update-input-group">
              <div className="password-update-input-wrapper">
                <input
                  type={showCurrentPassword ? 'text' : 'password'}
                  placeholder="Current Password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  onBlur={() => setTouched({ ...touched, currentPassword: true })}
                  className={`password-update-input ${touched.currentPassword && errors.currentPassword ? 'error' : ''}`}
                />
                <button
                  type="button"
                  onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                  className="password-update-eye-button"
                >
                  {showCurrentPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>
              {touched.currentPassword && errors.currentPassword && (
                <div className="password-update-error-message">
                  <X size={16} color="#ef4444" />
                  <span>{errors.currentPassword}</span>
                </div>
              )}
            </div>

            {/* New Password */}
            <div className="password-update-input-group">
              <div className="password-update-input-wrapper">
                <input
                  type={showNewPassword ? 'text' : 'password'}
                  placeholder="New Password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  onBlur={() => setTouched({ ...touched, newPassword: true })}
                  className={`password-update-input ${touched.newPassword && errors.newPassword ? 'error' : ''}`}
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword(!showNewPassword)}
                  className="password-update-eye-button"
                >
                  {showNewPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>

              {/* Password Strength Indicator */}
              {newPassword && (
                <div className="password-update-strength-container">
                  <div className="password-update-strength-header">
                    <span className="password-update-strength-label">Password Strength</span>
                    <span className={`password-update-strength-text ${passwordStrength.className}`}>
                      {passwordStrength.text}
                    </span>
                  </div>
                  <div className="password-update-strength-bar">
                    <div
                      className={`password-update-strength-fill ${passwordStrength.className}`}
                      style={{
                        width: `${passwordStrength.strength}%`, // Width still needs to be inline
                      }}
                    />
                  </div>
                </div>
              )}

              {touched.newPassword && errors.newPassword && (
                <div className="password-update-error-message">
                  <X size={16} color="#ef4444" />
                  <span>{errors.newPassword}</span>
                </div>
              )}
            </div>

            {/* Confirm Password */}
            <div className="password-update-input-group">
              <div className="password-update-input-wrapper">
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  placeholder="Confirm New Password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  onBlur={() => setTouched({ ...touched, confirmPassword: true })}
                  className={`password-update-input
                    ${touched.confirmPassword && errors.confirmPassword ? 'error' : ''}
                    ${confirmPassword && newPassword === confirmPassword && !errors.confirmPassword ? 'success' : ''}
                  `}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="password-update-eye-button"
                >
                  {showConfirmPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>

              {confirmPassword && newPassword === confirmPassword && !errors.confirmPassword && (
                <div className="password-update-success-message">
                  <Check size={16} color="#22c55e" />
                  <span>Passwords match</span>
                </div>
              )}

              {touched.confirmPassword && errors.confirmPassword && (
                <div className="password-update-error-message">
                  <X size={16} color="#ef4444" />
                  <span>{errors.confirmPassword}</span>
                </div>
              )}
            </div>

            {/* Update Button */}
            <button
              onClick={handleSubmit}
              disabled={Object.keys(errors).length > 0 || isLoading}
              className={`password-update-button ${Object.keys(errors).length > 0 || isLoading ? 'disabled' : ''}`}
            >
              {isLoading ? (
                <div className="password-update-loading-container">
                  <div className="password-update-spinner"></div>
                  <span>UPDATING...</span>
                </div>
              ) : (
                'UPDATE PASSWORD'
              )}
            </button>
          </div>

          {/* Security Tips */}
          <div className="password-update-tips-container">
            <h3 className="password-update-tips-title">Password Tips:</h3>
            <ul className="password-update-tips-list">
              <li>• Use at least 8 characters</li>
              <li>• Include uppercase and lowercase letters</li>
              <li>• Add numbers and special characters</li>
              <li>• Avoid common words or personal information</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UpdatePassword;