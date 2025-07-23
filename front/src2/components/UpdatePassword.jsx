import React, { useState } from 'react';
import { ArrowLeft, Eye, EyeOff, Check, X } from 'lucide-react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

const PasswordUpdateUI = () => {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [touched, setTouched] = useState({});
  const Navigate=useNavigate();

  const getPasswordStrength = (password) => {
    if (!password) return { strength: 0, text: '', color: '' };
    
    let strength = 0;
    if (password.length >= 8) strength++;
    if (/[a-z]/.test(password)) strength++;
    if (/[A-Z]/.test(password)) strength++;
    if (/[0-9]/.test(password)) strength++;
    if (/[^A-Za-z0-9]/.test(password)) strength++;

    if (strength <= 2) return { strength: 33, text: 'Weak', color: '#ef4444' };
    if (strength <= 4) return { strength: 66, text: 'Medium', color: '#eab308' };
    return { strength: 100, text: 'Strong', color: '#22c55e' };
  };

  const validateForm = () => {
    const errors = {};
    
    if (!currentPassword.trim()) {
      errors.currentPassword = 'Current password is required';
    }
    
    if (!newPassword.trim()) {
      errors.newPassword = 'New password is required';
    } else if (newPassword.length < 1) {
      errors.newPassword = 'Password must be at least 8 characters';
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


    const passenger_id=Number(localStorage.getItem('passengerId'));
      const errors = validateForm();
    if (Object.keys(errors).length > 0) return;
    
    try {
     
       const response = await axios.post('http://localhost:8080/service/update-password', {
            id:passenger_id,
            password:confirmPassword
        });

      console.log(response.data.status);
      console.log('Password updated successfully!');
      Navigate('/');
    }catch(err){
        console.log(err);
    }
  };

  const errors = validateForm();
  const passwordStrength = getPasswordStrength(newPassword);

  return (
    <div style={styles.container}>
      <div style={styles.card}>
        {/* Header */}
        <div style={styles.header}>
          <div style={styles.headerContent}>
            <button style={styles.backButton}>
              <ArrowLeft size={20} color="white" />
            </button>
            <h1 style={styles.headerTitle}>Update Password</h1>
          </div>
        </div>

        {/* Main Content */}
        <div style={styles.content}>
          <div style={styles.titleSection}>
            <h2 style={styles.title}>Set New Password</h2>
            <p style={styles.subtitle}>Choose a unique password to protect your account</p>
          </div>

          <div style={styles.formContainer}>
            {/* Current Password */}
            <div style={styles.inputGroup}>
              <div style={styles.inputWrapper}>
                <input
                  type={showCurrentPassword ? 'text' : 'password'}
                  placeholder="Current Password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  onBlur={() => setTouched({ ...touched, currentPassword: true })}
                  style={{
                    ...styles.input,
                    ...(touched.currentPassword && errors.currentPassword ? styles.inputError : {}),
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                  style={styles.eyeButton}
                >
                  {showCurrentPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>
              {touched.currentPassword && errors.currentPassword && (
                <div style={styles.errorMessage}>
                  <X size={16} color="#ef4444" />
                  <span>{errors.currentPassword}</span>
                </div>
              )}
            </div>

            {/* New Password */}
            <div style={styles.inputGroup}>
              <div style={styles.inputWrapper}>
                <input
                  type={showNewPassword ? 'text' : 'password'}
                  placeholder="New Password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  onBlur={() => setTouched({ ...touched, newPassword: true })}
                  style={{
                    ...styles.input,
                    ...(touched.newPassword && errors.newPassword ? styles.inputError : {}),
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword(!showNewPassword)}
                  style={styles.eyeButton}
                >
                  {showNewPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>
              
              {/* Password Strength Indicator */}
              {newPassword && (
                <div style={styles.strengthContainer}>
                  <div style={styles.strengthHeader}>
                    <span style={styles.strengthLabel}>Password Strength</span>
                    <span style={{ ...styles.strengthText, color: passwordStrength.color }}>
                      {passwordStrength.text}
                    </span>
                  </div>
                  <div style={styles.strengthBar}>
                    <div 
                      style={{
                        ...styles.strengthFill,
                        width: `${passwordStrength.strength}%`,
                        backgroundColor: passwordStrength.color,
                      }}
                    />
                  </div>
                </div>
              )}
              
              {touched.newPassword && errors.newPassword && (
                <div style={styles.errorMessage}>
                  <X size={16} color="#ef4444" />
                  <span>{errors.newPassword}</span>
                </div>
              )}
            </div>

            {/* Confirm Password */}
            <div style={styles.inputGroup}>
              <div style={styles.inputWrapper}>
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  placeholder="Confirm New Password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  onBlur={() => setTouched({ ...touched, confirmPassword: true })}
                  style={{
                    ...styles.input,
                    ...(touched.confirmPassword && errors.confirmPassword ? styles.inputError : {}),
                    ...(confirmPassword && newPassword === confirmPassword ? styles.inputSuccess : {}),
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  style={styles.eyeButton}
                >
                  {showConfirmPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>
              
              {confirmPassword && newPassword === confirmPassword && (
                <div style={styles.successMessage}>
                  <Check size={16} color="#22c55e" />
                  <span>Passwords match</span>
                </div>
              )}
              
              {touched.confirmPassword && errors.confirmPassword && (
                <div style={styles.errorMessage}>
                  <X size={16} color="#ef4444" />
                  <span>{errors.confirmPassword}</span>
                </div>
              )}
            </div>

            {/* Update Button */}
            <button
              onClick={handleSubmit}
              disabled={Object.keys(errors).length > 0}
              style={{
                ...styles.updateButton,
                ...( Object.keys(errors).length > 0 ? styles.updateButtonDisabled : {}),
              }}
            >
                UPDATE PASSWORD
            </button>
          </div>

          {/* Security Tips */}
          <div style={styles.tipsContainer}>
            <h3 style={styles.tipsTitle}>Password Tips:</h3>
            <ul style={styles.tipsList}>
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

const styles = {
  container: {
    minHeight: '100vh',
    width:'650px',
    background: 'linear-gradient(135deg, #7c3aed 0%, #6366f1 50%, #4f46e5 100%)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '20px',
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
  },
  card: {
    width: '100%',
    maxWidth: '850px',
    backgroundColor: 'white',
    borderRadius: '24px',
    boxShadow: '0 25px 50px rgba(0, 0, 0, 0.15)',
    overflow: 'hidden',
  },
  header: {
    background: 'rgba(255, 255, 255, 0.1)',
    backdropFilter: 'blur(10px)',
    borderBottom: '1px solid rgba(255, 255, 255, 0.2)',
    padding: '20px 24px',
  },
  headerContent: {
    display: 'flex',
    alignItems: 'center',
    gap: '16px',
  },
  backButton: {
    background: 'none',
    border: 'none',
    padding: '8px',
    borderRadius: '50%',
    cursor: 'pointer',
    transition: 'background-color 0.2s',
  },
  headerTitle: {
    color: 'white',
    fontSize: '18px',
    fontWeight: '600',
    margin: 0,
  },
  content: {
    padding: '32px',
  },
  titleSection: {
    textAlign: 'center',
    marginBottom: '32px',
  },
  title: {
    fontSize: '24px',
    fontWeight: '700',
    color: '#1f2937',
    margin: '0 0 8px 0',
  },
  subtitle: {
    fontSize: '16px',
    color: '#6b7280',
    margin: 0,
  },
  formContainer: {
    display: 'flex',
    flexDirection: 'column',
    gap: '24px',
  },
  inputGroup: {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
  },
  inputWrapper: {
    position: 'relative',
  },
  input: {
    width: '100%',
    padding: '16px 50px 16px 16px',
    fontSize: '16px',
    border: '2px solid #e5e7eb',
    borderRadius: '12px',
    backgroundColor: '#f9fafb',
    color: '#1f2937',
    transition: 'all 0.2s',
    outline: 'none',
    boxSizing: 'border-box',
  },
  inputError: {
    borderColor: '#ef4444',
    backgroundColor: '#fef2f2',
  },
  inputSuccess: {
    borderColor: '#22c55e',
    backgroundColor: '#f0fdf4',
  },
  eyeButton: {
    position: 'absolute',
    right: '12px',
    top: '50%',
    transform: 'translateY(-50%)',
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    color: '#9ca3af',
    padding: '4px',
  },
  strengthContainer: {
    marginTop: '12px',
  },
  strengthHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '4px',
  },
  strengthLabel: {
    fontSize: '14px',
    color: '#6b7280',
  },
  strengthText: {
    fontSize: '14px',
    fontWeight: '600',
  },
  strengthBar: {
    width: '100%',
    height: '8px',
    backgroundColor: '#e5e7eb',
    borderRadius: '4px',
    overflow: 'hidden',
  },
  strengthFill: {
    height: '100%',
    transition: 'all 0.5s ease',
    borderRadius: '4px',
  },
  errorMessage: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    color: '#ef4444',
    fontSize: '14px',
    marginTop: '8px',
  },
  successMessage: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    color: '#22c55e',
    fontSize: '14px',
    marginTop: '8px',
  },
  updateButton: {
    width: '100%',
    padding: '16px 24px',
    fontSize: '16px',
    fontWeight: '600',
    color: 'white',
    background: 'linear-gradient(135deg, #22c55e 0%, #16a34a 100%)',
    border: 'none',
    borderRadius: '12px',
    cursor: 'pointer',
    transition: 'all 0.2s',
    boxShadow: '0 4px 12px rgba(34, 197, 94, 0.3)',
  },
  updateButtonDisabled: {
    background: '#9ca3af',
    cursor: 'not-allowed',
    boxShadow: 'none',
  },
  loadingContainer: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '12px',
  },
  spinner: {
    width: '20px',
    height: '20px',
    border: '2px solid rgba(255, 255, 255, 0.3)',
    borderTop: '2px solid white',
    borderRadius: '50%',
    animation: 'spin 1s linear infinite',
  },
  tipsContainer: {
    marginTop: '24px',
    padding: '16px',
    backgroundColor: '#eff6ff',
    borderRadius: '12px',
    border: '1px solid #dbeafe',
  },
  tipsTitle: {
    fontSize: '16px',
    fontWeight: '600',
    color: '#1e40af',
    margin: '0 0 8px 0',
  },
  tipsList: {
    margin: 0,
    padding: 0,
    listStyle: 'none',
    color: '#1e40af',
    fontSize: '14px',
    lineHeight: '1.4',
  },
};

// Add keyframes for spinner animation
const styleSheet = document.createElement('style');
styleSheet.textContent = `
  @keyframes spin {
    0% { transform: rotate(0deg); }
    100% { transform: rotate(360deg); }
  }
`;
document.head.appendChild(styleSheet);

export default PasswordUpdateUI;