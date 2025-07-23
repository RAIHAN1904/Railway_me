import React, { useState, useEffect, useCallback, memo } from 'react';
import { User, Mail, Phone, CreditCard, Calendar, MapPin, Edit3, Lock, MessageCircle, LogOut, Shield, Save, X, Check, LogIn, ArrowLeft, Home } from 'lucide-react'; // Added ArrowLeft and Home
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { jwtDecode } from 'jwt-decode';
import './UserAccount.css';

const backend_url = process.env.REACT_APP_BACKEND_URL;

// --- Helper Components Definitions ---
// These components MUST be defined before they are used in ProfileCard.

/**
 * A memoized input component for editing profile fields.
 */
const EditInput = memo(({ label, value, field, type = 'text', placeholder, onChange }) => {
  return (
    <div className="edit-input-group">
      <label className="edit-input-label">{label}</label>
      <input
        type={type}
        value={value ?? ''}
        onChange={(e) => onChange(field, e.target.value)}
        placeholder={placeholder}
        className="edit-input-field"
      />
    </div>
  );
});

/**
 * A component to display a single profile field with an icon and label.
 */
const ProfileField = ({ icon: Icon, label, value, verified = false }) => {
  const [isHovered, setIsHovered] = useState(false);

  return (
    <div
      className={`profile-field ${isHovered ? 'profile-field-hovered' : ''}`}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div className="profile-field-icon-wrapper">
        <Icon size={24} />
      </div>
      <div className="profile-field-content">
        <div className="profile-field-label">{label}</div>
        <div className="profile-field-value">
          {value}
          {verified && (
            <span className="profile-field-verified-badge">
              <Shield size={10} style={{ marginRight: '4px' }} />
              VERIFIED
            </span>
          )}
        </div>
      </div>
    </div>
  );
};

/**
 * A reusable action button component with an icon and different variants.
 */
const ActionButton = ({ icon: Icon, label, action, variant = 'secondary', onClick, disabled }) => {
  const [isHovered, setIsHovered] = useState(false);

  const getButtonClass = () => {
    let classes = ['action-button'];
    switch (variant) {
      case 'primary':
        classes.push(isHovered ? 'action-button-primary-hover' : 'action-button-primary');
        break;
      case 'danger':
        classes.push('action-button-danger');
        break;
      case 'secondary-outline':
        classes.push('action-button-secondary-outline');
        break;
      default:
        classes.push(isHovered ? 'action-button-secondary-hover' : 'action-button-secondary');
        break;
    }
    return classes.join(' ');
  };

  return (
    <button
      className={getButtonClass()}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onClick={onClick || (() => console.log(`${action} clicked`))}
      disabled={disabled}
    >
      <Icon size={20} style={{ marginRight: '8px' }} />
      {label}
    </button>
  );
};

// --- Main Component: ProfileCard ---

const ProfileCard = () => {
  // State variables for displaying user data
  const [address, setAddress] = useState('');
  const [email, setEmail] = useState('');
  const [birth, setBirth] = useState('');
  const [name, setName] = useState('');
  const [identification, setIdentification] = useState('');
  const [postal_code, setPostal_code] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('');

  // State variables for UI logic
  const [isEditing, setIsEditing] = useState(false);
  const [editData, setEditData] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [passengerIdFromToken, setPassengerIdFromToken] = useState(null);

  const navigate = useNavigate();

  // Effect hook to run once on component mount and when passengerIdFromToken changes
  useEffect(() => {
    const token = localStorage.getItem('token');
    const loggedInStatus = !!token;
    setIsLoggedIn(loggedInStatus);

    let decodedId = null;
    if (token) {
      try {
        const decodedToken = jwtDecode(token);
        decodedId = decodedToken.id;
        setPassengerIdFromToken(decodedId);
      } catch (error) {
        console.error("Error decoding JWT token:", error);
        handleLogout();
        return;
      }
    } else {
      setPassengerIdFromToken(null);
    }

    const fetchPassengerData = async () => {
      if (!loggedInStatus || !decodedId) {
        console.log("Fetch skipped: User not logged in or could not decode passenger ID from token.");
        setName('');
        setAddress('');
        setBirth('');
        setEmail('');
        setPhone('');
        setIdentification('');
        setPostal_code('');
        setCity('');
        return;
      }

      try {
        const response = await axios.post(`${backend_url}/profile/user-account`,
          {},
          {
            headers: {
              Authorization: `Bearer ${token}`
            }
          }
        );

        const data = response.data;
        console.log("Data received from backend:", data);

        setName(data.full_name);
        setAddress(data.address);
        setBirth(data.date_of_birth);
        setEmail(data.email);
        setPhone(data.phone);
        setIdentification(data.identification_number);
        setPostal_code(data.postal_code);
        setCity(data.city);
      } catch (err) {
        console.error("Failed to fetch passenger data:", err);
        if (axios.isAxiosError(err) && err.response && (err.response.status === 401 || err.response.status === 403)) {
          alert("Your session has expired or is invalid. Please log in again.");
          handleLogout();
        } else {
          alert("Failed to load profile data. Please try again later.");
        }
      }
    };

    fetchPassengerData();
  }, [navigate, passengerIdFromToken]);

  const handleLogout = () => {
    localStorage.clear();
    setIsLoggedIn(false);
    setPassengerIdFromToken(null);
    navigate('/login');
  };

  const handleLogin = () => navigate('/login');
  const handleUpdatePassword = () => navigate('/update-password');

  // New navigation handlers
  const handleGoBack = () => {
    navigate(-1); // Go back to the previous page
  };

  const handleGoHome = () => {
    navigate('/home'); // Navigate to the home page
  };

  const handleEditClick = () => {
    setIsEditing(true);
    setEditData({ name, email, phone, address, postal_code, city });
  };

  const handleCancelEdit = () => {
    setIsEditing(false);
    setEditData({});
    setSaveMessage('');
  };

  const handleInputChange = useCallback((field, value) => {
    setEditData(prev => ({ ...prev, [field]: value }));
  }, []);

  const handleSaveProfile = async () => {
    setIsLoading(true);
    setSaveMessage('');

    const token = localStorage.getItem('token');
    if (!token) {
      setSaveMessage('Not authenticated. Please log in.');
      setIsLoading(false);
      return;
    }

    try {
      const response = await axios.post(`${backend_url}/profile/update-user-account`, {
        name: editData.name,
        email: editData.email,
        phone: editData.phone,
        address: editData.address,
        postal_code: Number(editData.postal_code),
        city: editData.city
      }, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      if (response.data.status) {
        setName(editData.name);
        setEmail(editData.email);
        setPhone(editData.phone);
        setAddress(editData.address);
        setPostal_code(editData.postal_code);
        setCity(editData.city);

        setSaveMessage('Profile updated successfully!');
        setIsEditing(false);
        setTimeout(() => setSaveMessage(''), 3000);
      } else {
        setSaveMessage('Error updating profile. Please try again.');
      }
    } catch (err) {
      console.error("Failed to update profile:", err);
      if (axios.isAxiosError(err) && err.response && (err.response.status === 401 || err.response.status === 403)) {
        alert("Your session has expired or is invalid. Please log in again to save changes.");
        handleLogout();
      } else {
        setSaveMessage('Server error. Please try again later.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const profileData = { name, email, phone, idNumber: identification, dateOfBirth: birth, postCode: postal_code, address, city };

  return (
    <div className="profile-card-container">
      <div className="profile-card-wrapper">
        <div className="profile-card">
          <div className="profile-card-header">
            {/* Back Button */}
            <button className="profile-back-button" onClick={handleGoBack} title="Go Back">
              <ArrowLeft size={24} color="white" />
            </button>

            <div className="profile-header-content">
              <div className="profile-avatar-wrapper">
                <User size={40} />
              </div>
              <div className="profile-header-text">
                <h1 className="profile-title">
                  {isLoggedIn ? (isEditing ? editData.name : profileData.name) : "Guest User"}
                </h1>
                <p className="profile-subtitle">
                  {isLoggedIn ? (isEditing ? 'Edit Profile Information' : 'Profile Information') : "Please log in to view your profile."}
                </p>
              </div>
            </div>

            {/* Home Button and Conditional Cancel Button */}
            <div className="profile-header-actions">
              <button className="profile-home-button" onClick={handleGoHome} title="Go to Home">
                <Home size={24} color="white" />
              </button>
              {isEditing && (
                <button onClick={handleCancelEdit} className="profile-cancel-button" title="Cancel Edit">
                  <X size={24} />
                </button>
              )}
            </div>
          </div>

          {saveMessage && (
            <div className={`save-message ${saveMessage.includes('Error') ? 'save-message-error' : 'save-message-success'}`}>
              <Check size={20} style={{ marginRight: '8px' }} />
              {saveMessage}
            </div>
          )}

          <div className="profile-content">
            {isLoggedIn ? (
              isEditing ? (
                <div>
                  <div className="profile-edit-grid">
                    <div>
                      <EditInput label="Full Name" value={editData.name} field="name" placeholder="Enter your full name" onChange={handleInputChange} />
                      <EditInput label="Email Address" value={editData.email} field="email" type="email" placeholder="Enter your email" onChange={handleInputChange} />
                      <EditInput label="Phone Number" value={editData.phone} field="phone" type="tel" placeholder="Enter your phone number" onChange={handleInputChange} />
                    </div>
                    <div>
                      <EditInput label="Address" value={editData.address} field="address" placeholder="Enter your address" onChange={handleInputChange} />
                      <EditInput label="Postal Code" value={editData.postal_code} field="postal_code" placeholder="Enter your postal code" onChange={handleInputChange} />
                      <EditInput label="City" value={editData.city} field="city" placeholder="Enter your city" onChange={handleInputChange} />
                    </div>
                  </div>
                  <div className="profile-edit-actions">
                    <ActionButton icon={Save} label={isLoading ? "Saving..." : "Save Changes"} action="save-profile" variant="primary" onClick={handleSaveProfile} disabled={isLoading} />
                    <ActionButton icon={X} label="Cancel" action="cancel-edit" variant="secondary-outline" onClick={handleCancelEdit} disabled={isLoading} />
                  </div>
                </div>
              ) : (
                <div className="profile-view-grid">
                  <div>
                    <ProfileField icon={User} label="Name" value={profileData.name} />
                    <ProfileField icon={Mail} label="Email" value={profileData.email} />
                    <ProfileField icon={Phone} label="Primary Mobile Number" value={profileData.phone} />
                    <ProfileField icon={CreditCard} label="Identification Number" value={profileData.idNumber} verified={true} />
                  </div>
                  <div>
                    <ProfileField icon={Calendar} label="Date of Birth" value={profileData.dateOfBirth} />
                    <ProfileField icon={MapPin} label="Post Code" value={profileData.postCode} />
                    <ProfileField icon={MapPin} label="Address" value={profileData.address} />
                    <ProfileField icon={MapPin} label="Home town" value={profileData.city} />
                  </div>
                </div>
              )
            ) : (
              <div className="not-logged-in-message">
                <p>It seems you are not logged in. Please log in to manage your profile.</p>
                <ActionButton icon={LogIn} label="Log In" action="log-in" variant="primary" onClick={handleLogin} />
              </div>
            )}
          </div>

          {isLoggedIn && !isEditing && (
            <>
              <div className="profile-action-buttons-section">
                <div style={{ marginBottom: '20px' }}>
                  <ActionButton icon={Edit3} label="EDIT PROFILE" action="edit-profile" variant="primary" onClick={handleEditClick} />
                </div>
                <div className="profile-secondary-actions">
                  <ActionButton icon={Lock} label="Update Password" action="update-password" variant="secondary" onClick={handleUpdatePassword} />
                  <ActionButton icon={MessageCircle} label="Contact Us" action="contact-us" variant="secondary" />
                </div>
              </div>
              <div className="profile-logout-section">
                <ActionButton icon={LogOut} label="Log Out" action="log-out" variant="danger" onClick={handleLogout} />
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default ProfileCard;