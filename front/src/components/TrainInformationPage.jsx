import React, { useEffect, useState } from 'react';
import { Clock, Loader2, MapPin } from 'lucide-react';
import './TrainInformationPage.css';
import axios from 'axios';
import { Link, useNavigate } from 'react-router-dom';
import { User } from 'lucide-react'; // Import the User icon


const backend_url = process.env.REACT_APP_BACKEND_URL;

const TrainInformationPage = () => {
  const navigate = useNavigate();
  const [allTrainNames, setAllTrainNames] = useState([]);
  const [selectedTrainName, setSelectedTrainName] = useState('');
  const [trainDetails, setTrainDetails] = useState(null);
  const [isLoadingTrains, setIsLoadingTrains] = useState(false);
  const [isLoadingDetails, setIsLoadingDetails] = useState(false);
  const [error, setError] = useState('');

  // Helper function to format duration string
  const formatDuration = (duration) => {
    if (!duration) return '-';
    const parts = duration.split(':');
    const hours = parseInt(parts[0], 10);
    const minutes = parseInt(parts[1], 10);
    let formatted = '';
    if (hours > 0) {
      formatted += `${hours}h`;
    }
    if (minutes > 0) {
      formatted += `${minutes}min`;
    }
    return formatted || '-';
  };

  // Helper function to convert 24-hour time to 12-hour format with AM/PM
  const formatTime12Hour = (time24hr) => {
    if (!time24hr) return '-';
    const [hourStr, minuteStr] = time24hr.split(':');
    let hour = parseInt(hourStr, 10);
    const minute = minuteStr;
    const ampm = hour >= 12 ? 'PM' : 'AM';

    hour = hour % 12;
    hour = hour === 0 ? 12 : hour;

    return `${hour.toString().padStart(2, '0')}:${minute} ${ampm}`;
  };


  useEffect(() => {
    const fetchTrainNames = async () => {
      setIsLoadingTrains(true);
      setError('');
      try {
        const response = await axios.get(`${backend_url}/service/get-trains`);
        if (response.data && response.data.trains) {
          setAllTrainNames(response.data.trains);
          if (response.data.trains.length > 0) {
            setSelectedTrainName(response.data.trains[0].name);
          }
        }
      } catch (err) {
        console.error("Failed to fetch train names:", err);
        setError("Failed to load train names. Please ensure the backend is running and accessible.");
      } finally {
        setIsLoadingTrains(false);
      }
    };
    fetchTrainNames();
  }, []);

  useEffect(() => {
    const fetchTrainDetails = async () => {
      if (!selectedTrainName) {
        setTrainDetails(null);
        return;
      }

      setIsLoadingDetails(true);
      setError('');

      try {
        const response = await fetch(`${backend_url}/service/train-information`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ train_name: selectedTrainName })
        });

        if (!response.ok) {
          if (response.status === 404) {
            setTrainDetails(null);
            setError(`No details found for "${selectedTrainName}".`);
          } else {
            throw new Error(`HTTP error! status: ${response.status}`);
          }
        } else {
          const trainData = await response.json();

          if (trainData && trainData.train_name && trainData.stops) {
            setTrainDetails({
              ...trainData,
              days_off: ['Fri'], // Example: As seen in screenshot
              runs_on_days: { // Assuming backend sends this or we hardcode for now
                Mon: true, Tue: true, Wed: true, Thu: true,
                Fri: false, Sat: true, Sun: true // Friday is off day in screenshot
              },
              fares: null // No fares in screenshot
            });
          } else {
            setTrainDetails(null);
            setError(`No details found or invalid data format for "${selectedTrainName}".`);
          }
        }
      } catch (err) {
        console.error(`Failed to fetch details for ${selectedTrainName}:`, err);
        setError(`Failed to load details for "${selectedTrainName}". Please try again.`);
        setTrainDetails(null);
      } finally {
        setIsLoadingDetails(false);
      }
    };

    fetchTrainDetails();
  }, [selectedTrainName]);

  const daysOfWeek = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  const handleAccountClick = () => {
    navigate('/account'); // Navigate to the account page
  };
  const isLoggedIn = localStorage.getItem('isLoggedIn');


  return (
    <div className="train-info-page-container">
      {/* Header Section (from previous implementation, matching Home.jsx) */}
      <header className="navbar">
        <div className="nav-container">
          <Link to="/home" className="brand">Bangladesh Railway</Link>
        </div>
        <nav className="nav-links">
          <Link to="/home" className="nav-item">Home</Link>
          <Link to="/train-information" className="nav-item active">Train Information</Link>
          <Link to="/my-tickets" className="nav-item">My Tickets</Link>
          <Link to="/contact-us" className="nav-item">Contact Us</Link>
        </nav>
        <div className="account-icon-container">
          {isLoggedIn ? (
            <>
              {/* <span>{localStorage.getItem('username') || 'SANJOY KUMAR SHU...'}</span> */}
              <button className="account-icon-button" onClick={handleAccountClick} title="My Account">
                <User size={20} color="#fff" />
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="nav-item">Login</Link>
              <Link to="/register" className="nav-item">Register</Link>
            </>
          )}
        </div>
      </header>


      <div className="content-wrapper">
        {/* Left Panel: Train Selection */}
        <section className="train-selection-panel">
          <h2 className="panel-title">Select Your Preferred Train</h2>
          <div className="input-group">
            <label htmlFor="train-select" className="input-label">TRAIN NAME</label>
            {isLoadingTrains ? (
              <div className="loading-indicator">
                <Loader2 className="loader-icon" /> Loading Trains...
              </div>
            ) : (
              <>
                <select
                  id="train-select"
                  className="train-select-dropdown"
                  value={selectedTrainName}
                  onChange={(e) => setSelectedTrainName(e.target.value)}
                  disabled={allTrainNames.length === 0 && !error}
                >
                  <option value="">-- Select a Train --</option>
                  {allTrainNames.map((trainObject) => (
                    <option key={trainObject.name} value={trainObject.name}>
                      {trainObject.name}
                    </option>
                  ))}
                </select>
                {error && <p className="error-message-inline">{error}</p>}
              </>
            )}
            <button className="search-btn">SEARCH</button>
          </div>
        </section>

        {/* Right Panel: Train Details & Routes */}
        <main className="train-details-panel">
          {isLoadingDetails ? (
            <div className="loading-indicator-details">
              <Loader2 className="loader-icon large" /> Loading Train Details...
            </div>
          ) : trainDetails ? (
            <div className="train-display-card">
              <div className="train-card-header">
                <h2 className="train-card-name">
                  {trainDetails.train_name}
                </h2>
                <div className="train-runs-on">
                  <span>Runs on: </span>
                  {daysOfWeek.map(day => (
                    <span
                      key={day}
                      className={`day-label ${trainDetails.runs_on_days && trainDetails.runs_on_days[day] === false ? 'off-day' : ''}`}
                    >
                      {day}
                    </span>
                  ))}
                </div>
                {/* ADDED: Total Journey Duration */}
                {trainDetails.total_journey_duration && (
                  <div className="total-duration-display">
                    <Clock size={16} className="clock-icon" />
                    Total Journey: {formatDuration(trainDetails.total_journey_duration)}
                  </div>
                )}
              </div>

              {/* Routes Section - NOW A TABLE */}
              <div className="routes-section">
                <h3 className="routes-title">Routes</h3>
                <div className="train-route-table-container"> {/* Wrapper for table for overflow */}
                  <table className="train-route-table">
                    <thead>
                      <tr>
                        <th>Station</th>
                        <th>Arrival</th>
                        <th>Departure</th>
                        <th>Halt Duration</th>
                      </tr>
                    </thead>
                    <tbody>
                      {trainDetails.stops.map((stop, index) => (
                        <tr key={index}>
                          <td className="station-cell">
                            <MapPin size={14} className="map-pin-icon" />
                            {stop.station_name.replace(/_/g, ' ')}
                          </td>
                          <td>{stop.arrival_time ? formatTime12Hour(stop.arrival_time) : '-'}</td>
                          <td>{stop.departure_time ? formatTime12Hour(stop.departure_time) : '-'}</td>
                          <td>{stop.halt_duration && stop.halt_duration !== "00:00:00" ? formatDuration(stop.halt_duration) : '-'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          ) : (
            !isLoadingTrains && !error && !selectedTrainName && (
              <p className="no-train-selected-message">Please select a train from the dropdown above to view its details.</p>
            )
          )}
          {error && !isLoadingDetails && !trainDetails && <p className="error-message-details">{error}</p>}
        </main>
      </div>

      <footer className="page-footer">
        <p>&copy; {new Date().getFullYear()} Bangladesh Railway E-ticketing Service. All rights reserved.</p>
      </footer>
    </div>
  );
};

export default TrainInformationPage;