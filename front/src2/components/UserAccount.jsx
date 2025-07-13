import React, { useState, useEffect, useCallback, memo } from 'react';
import { User, Mail, Phone, CreditCard, Calendar, MapPin, Edit3, Lock, MessageCircle, LogOut, Shield, Save, X, Check } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';


// --- Helper Components (Defined outside for performance) ---

// Memoized EditInput to prevent re-renders and focus loss
const EditInput = memo(({ label, value, field, type = 'text', placeholder, onChange }) => {
  return (
    <div style={{ marginBottom: '16px' }}>
      <label style={{
        display: 'block',
        fontSize: '14px',
        fontWeight: '500',
        color: '#374151',
        marginBottom: '8px'
      }}>{label}</label>
      <input
        type={type}
        value={value ?? ''} // Use nullish coalescing for cleaner handling of null/undefined
        onChange={(e) => onChange(field, e.target.value)}
        placeholder={placeholder}
        style={{
          width: '100%',
          padding: '12px 16px',
          borderRadius: '8px',
          border: '2px solid #e5e7eb',
          fontSize: '16px',
          transition: 'border-color 0.2s ease',
          boxSizing: 'border-box'
        }}
        onFocus={(e) => e.target.style.borderColor = '#10b981'}
        onBlur={(e) => e.target.style.borderColor = '#e5e7eb'}
      />
    </div>
  );
});

// ProfileField Component
const ProfileField = ({ icon: Icon, label, value, verified = false }) => {
  const [isHovered, setIsHovered] = useState(false);

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        padding: '16px 20px',
        backgroundColor: isHovered ? '#e9ecef' : '#f8f9fa',
        borderRadius: '14px',
        marginBottom: '12px',
        transition: 'all 0.2s ease',
        cursor: 'pointer',
        border: `1px solid ${isHovered ? '#10b981' : 'transparent'}`
      }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div style={{
        width: '48px',
        height: '48px',
        backgroundColor: '#fff3e0',
        borderRadius: '12px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: '16px',
        flexShrink: 0
      }}>
        <Icon size={24} color="#f57c00" />
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{
          fontSize: '14px',
          color: '#6c757d',
          marginBottom: '4px',
          fontWeight: '500'
        }}>{label}</div>
        <div style={{
          fontSize: '18px',
          fontWeight: '600',
          color: '#212529',
          display: 'flex',
          alignItems: 'center',
          wordBreak: 'break-word'
        }}>
          {value}
          {verified && (
            <span style={{
              marginLeft: '8px',
              padding: '4px 8px',
              backgroundColor: '#10b981',
              color: 'white',
              fontSize: '10px',
              borderRadius: '10px',
              display: 'flex',
              alignItems: 'center',
              fontWeight: '600',
              flexShrink: 0
            }}>
              <Shield size={10} style={{ marginRight: '4px' }} />
              VERIFIED
            </span>
          )}
        </div>
      </div>
    </div>
  );
};

// ActionButton Component
const ActionButton = ({ icon: Icon, label, action, variant = 'secondary', onClick, disabled }) => {
  const [isHovered, setIsHovered] = useState(false);

  const getButtonStyle = () => {
    let baseStyle = {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '12px 20px',
      borderRadius: '12px',
      border: 'none',
      fontSize: variant === 'danger' ? '17px' : '16px',
      fontWeight: '600', // Typo fixed here
      cursor: 'pointer',
      transition: 'all 0.2s ease',
      width: '100%'
    };

    switch (variant) {
      case 'primary':
        return {
          ...baseStyle,
          backgroundColor: isHovered ? '#059669' : '#10b981',
          color: 'white'
        };
      case 'danger':
        return {
          ...baseStyle,
          backgroundColor: '#fff5f5',
          color: '#dc3545'
        };
      case 'secondary-outline':
        return {
          ...baseStyle,
          backgroundColor: 'white',
          color: '#6b7280',
          border: '2px solid #e5e7eb'
        };
      default: // secondary
        return {
          ...baseStyle,
          backgroundColor: isHovered ? '#e9ecef' : '#f8f9fa',
          color: '#495057'
        };
    }
  };

  return (
    <button
      style={getButtonStyle()}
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


// --- Main ProfileCard Component ---

const ProfileCard = () => {
  const [address, setAddress] = useState('');
  const [email, setEmail] = useState('');
  const [birth, setBirth] = useState('');
  const [name, setName] = useState('');
  const [identification, setIdentification] = useState('');
  const [postal_code, setPostal_code] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('');

  // Edit mode state
  const [isEditing, setIsEditing] = useState(false);
  const [editData, setEditData] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');

  const navigate = useNavigate();
  const passenger_id = Number(localStorage.getItem('passengerId'));

  useEffect(() => {
    const fetchPassengerData = async () => {
      if (!passenger_id) return;
      try {
        const response = await axios.post('http://localhost:8080/service/user-account', {
          passenger_id: passenger_id,
        });

        const data = response.data;
        setName(data.full_name);
        setAddress(data.address);
        setBirth(data.formattedDateOfBirth);
        setEmail(data.email);
        setPhone(data.phone);
        setIdentification(data.identification_number);
        setPostal_code(data.postal_code);
        setCity(data.cty);
      } catch (err) {
        console.error("Failed to fetch passenger data:", err);
      }
    };

    fetchPassengerData();
  }, [passenger_id]);

  const handleLogout = () => {
    localStorage.removeItem('isLoggedIn');
    localStorage.removeItem('loginTimestamp');
    navigate('/');
  };

  const handleUpdatePassword =()=>{
    navigate('/update-password');
  }

  const handleEditClick = () => {
    setIsEditing(true);
    setEditData({
      name: name || '',
      email: email || '',
      phone: phone || '',
      address: address || '',
      postal_code: postal_code || '',
      city: city || ''
    });
  };

  const handleCancelEdit = () => {
    setIsEditing(false);
    setEditData({});
    setSaveMessage('');
  };

  const handleInputChange = useCallback((field, value) => {
    setEditData(prev => ({
      ...prev,
      [field]: value
    }));
  }, []);

const handleSaveProfile = async () => {
  setIsLoading(true);
  setSaveMessage('');

  // Use existing value if the input field is null or empty
  const userfullName = editData.name || name;
  const useremail = editData.email || email;
  const userphone = editData.phone || phone;
  const useraddress = editData.address || address;
  const userpostalCode = editData.postal_code || postal_code;
  const usercity = editData.city || city;
 
  try {
    console.log("Sending request...");
    const response = await axios.post('http://localhost:8080/service/update-user-account', {
      id: Number(passenger_id),
      name: userfullName,
      email: useremail,
      phone: userphone,
      address: useraddress,
      postal_code: Number(userpostalCode),
      city: usercity
    });

   console.log(response.data);

    if (response.data.status) {
      // Update the state with the new values
      setName(userfullName);
      setEmail(useremail);
      setPhone(userphone);
      setAddress(useraddress);
      setPostal_code(userpostalCode);
      setCity(usercity);

      setSaveMessage('Profile updated successfully!');
      setIsEditing(false);

      setTimeout(() => setSaveMessage(''), 3000);
    } else {
      setSaveMessage('Error updating profile. Please try again.');
    }
  } catch (err) {
    console.error("Failed to update profile:", err);
    setSaveMessage('Error updating profile. Please try again.');
  } finally {
    setIsLoading(false);
  }
};

  const profileData = {
    name: name,
    email: email,
    phone: phone,
    idNumber: identification,
    dateOfBirth: birth,
    postCode: postal_code,
    address: address,
    city: city
  };

  const [windowWidth, setWindowWidth] = useState(window.innerWidth);

  useEffect(() => {
    const handleResize = () => setWindowWidth(window.innerWidth);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  return (
    <div style={{
      minHeight: '100vh',
      overflow: 'auto',
      backgroundColor: '#f8f9fa',
      padding: '24px',
      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
    }}>
      <div style={{
        maxWidth: '1400px',
        margin: '0 auto',
        width: '100%'
      }}>
        <div style={{
          backgroundColor: 'white',
          borderRadius: '20px',
          boxShadow: '0 12px 40px rgba(0,0,0,0.1)',
          overflow: 'hidden'
        }}>
          {/* Header */}
          <div style={{
            background: 'linear-gradient(135deg, #10b981, #059669)',
            padding: '32px',
            color: 'white'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center' }}>
                <div style={{
                  width: '80px',
                  height: '80px',
                  backgroundColor: 'rgba(255,255,255,0.2)',
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginRight: '20px',
                  flexShrink: 0
                }}>
                  <User size={40} />
                </div>
                <div style={{ minWidth: 0 }}>
                  <h1 style={{
                    fontSize: windowWidth < 768 ? '24px' : '32px',
                    fontWeight: 'bold',
                    margin: '0 0 6px 0',
                    wordBreak: 'break-word'
                  }}>{isEditing ? editData.name : profileData.name}</h1>
                  <p style={{
                    fontSize: '18px',
                    color: 'rgba(255,255,255,0.8)',
                    margin: 0
                  }}>{isEditing ? 'Edit Profile Information' : 'Profile Information'}</p>
                </div>
              </div>
              {isEditing && (
                <button
                  onClick={handleCancelEdit}
                  style={{
                    backgroundColor: 'rgba(255,255,255,0.2)',
                    border: 'none',
                    borderRadius: '8px',
                    padding: '8px',
                    color: 'white',
                    cursor: 'pointer'
                  }}
                >
                  <X size={24} />
                </button>
              )}
            </div>
          </div>

          {/* Success/Error Message */}
          {saveMessage && (
            <div style={{
              backgroundColor: saveMessage.includes('Error') ? '#fef2f2' : '#f0fdf4',
              color: saveMessage.includes('Error') ? '#dc2626' : '#16a34a',
              padding: '12px 32px',
              display: 'flex',
              alignItems: 'center',
              borderBottom: '1px solid #e5e7eb'
            }}>
              <Check size={20} style={{ marginRight: '8px' }} />
              {saveMessage}
            </div>
          )}

          {/* Profile Content */}
          <div style={{ padding: '32px' }}>
            {isEditing ? (
              /* Edit Mode */
              <div>
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: windowWidth > 768 ? 'repeat(2, 1fr)' : '1fr',
                  gap: '32px'
                }}>
                  <div>
                    <EditInput label="Full Name" value={editData.name} field="name" placeholder="Enter your full name" onChange={handleInputChange} />
                    <EditInput label="Email Address" value={editData.email} field="email" type="email" placeholder="Enter your email address" onChange={handleInputChange} />
                    <EditInput label="Phone Number" value={editData.phone} field="phone" type="tel" placeholder="Enter your phone number" onChange={handleInputChange} />
                  </div>
                  <div>
                    <EditInput label="Address" value={editData.address} field="address" placeholder="Enter your address" onChange={handleInputChange} />
                    <EditInput label="Postal Code" value={editData.postal_code} field="postal_code" placeholder="Enter your postal code" onChange={handleInputChange} />
                    <EditInput label="City" value={editData.city} field="city" placeholder="Enter your city" onChange={handleInputChange} />
                  </div>
                </div>

                <div style={{
                  display: 'flex',
                  gap: '16px',
                  marginTop: '32px',
                  paddingTop: '24px',
                  borderTop: '1px solid #e5e7eb'
                }}>
                  <ActionButton icon={Save} label={isLoading ? "Saving..." : "Save Changes"} action="save-profile" variant="primary" onClick={handleSaveProfile} disabled={isLoading} />
                  <ActionButton icon={X} label="Cancel" action="cancel-edit" variant="secondary-outline" onClick={handleCancelEdit} disabled={isLoading} />
                </div>
              </div>
            ) : (
              /* View Mode */
              <div>
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: windowWidth > 768 ? 'repeat(2, 1fr)' : '1fr',
                  gap: '20px'
                }}>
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
              </div>
            )}
          </div>

          {/* Action Buttons - Only show in view mode */}
          {!isEditing && (
            <>
              <div style={{ padding: '32px', borderTop: '1px solid #e9ecef' }}>
                <div style={{ marginBottom: '20px' }}>
                  <ActionButton icon={Edit3} label="EDIT PROFILE" action="edit-profile" variant="primary" onClick={handleEditClick} />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '16px', marginBottom: '20px' }}>
                  <ActionButton icon={Lock} label="Update Password" action="update-password" variant="secondary" onClick={handleUpdatePassword} />
                  <ActionButton icon={MessageCircle} label="Contact Us" action="contact-us" variant="secondary" />
                </div>
              </div>

              {/* Logout Button */}
              <div style={{ padding: '3px 30px 45px 32px', borderTop: '1px solid #e9ecef', backgroundColor: '#f8f9fa' }}>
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