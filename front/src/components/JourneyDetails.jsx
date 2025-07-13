import React, { useEffect, useState } from 'react';
import { Users, ArrowRight, ArrowLeft, Train, User } from 'lucide-react'; // Import User icon
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { jwtDecode } from 'jwt-decode';
import './JourneyDetails.css';

const backend_url = process.env.REACT_APP_BACKEND_URL;

const JourneyDetails = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('past');
  const [upcomingTrips, setUpcomingTrips] = useState([]);
  const [pastTrips, setPastTrips] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const formatDateTime = (dateString, timeString) => {
    const date = new Date(dateString);
    const [hours, minutes] = timeString.split(':');
    date.setHours(Number(hours));
    date.setMinutes(Number(minutes));
    const day = date.getDate().toString().padStart(2, '0');
    const month = date.toLocaleString('en-US', { month: 'short' }).toUpperCase();
    const time = date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });
    return `${day} ${month} ${time}`;
  };

  const formatJourneyDuration = (durationStr) => {
    const [hours, minutes] = durationStr.split(':');
    return `${hours}h ${minutes}m`;
  };

  const mapApiTripToDisplayTrip = (trip) => ({
    trainName: trip.train_name,
    estimatedBookings: 0,
    departureStation: trip.from_station.toUpperCase(),
    departureTime: formatDateTime(trip.journey_date, trip.departure_time),
    arrivalStation: trip.to_station.toUpperCase(),
    arrivalTime: formatDateTime(trip.arrival_date, trip.arrival_time),
    journeyDuration: formatJourneyDuration(trip.duration),
    pnrNumber: trip.prn || 'N/A',
    ticketFare: `৳${parseFloat(trip.fare).toFixed(2)}`
  });

  const handleUserLogout = () => {
    localStorage.clear();
    navigate('/login');
  };

  useEffect(() => {
    const jwtToken = localStorage.getItem('token');
    if (!jwtToken) {
      setError('You are not logged in. Please log in to view your trips.');
      setIsLoading(false);
      return;
    }

    let currentPassengerId = null;
    try {
      const decodedToken = jwtDecode(jwtToken);
      currentPassengerId = decodedToken.id;
    } catch (err) {
      console.error("Error decoding JWT token:", err);
      setError('Invalid session. Please log in again.');
      setIsLoading(false);
      handleUserLogout();
      return;
    }

    const fetchUserTrips = async (tripCategory) => {
      setError(null);
      try {
        const apiUrl = `${backend_url}/service/${tripCategory}/${currentPassengerId}`;
        const response = await axios.get(apiUrl, {
          headers: {
            Authorization: `Bearer ${jwtToken}`
          }
        });

        const processedTrips = response.data.map(mapApiTripToDisplayTrip);
        if (tripCategory === 'upcoming') {
          setUpcomingTrips(processedTrips);
        } else if (tripCategory === 'past') {
          setPastTrips(processedTrips);
        }
      } catch (err) {
        console.error(`Failed to fetch ${tripCategory} trips:`, err);
        if (axios.isAxiosError(err) && err.response) {
          if (err.response.status === 401 || err.response.status === 403) {
            setError('Your session has expired. Please log in again.');
            handleUserLogout();
          } else {
            setError(`Failed to load ${tripCategory} trips: ${err.response.data.message || 'Server error.'}`);
          }
        } else {
          setError(`Failed to load ${tripCategory} trips. Please check your network connection.`);
        }
      }
    };

    const loadAllTrips = async () => {
      setIsLoading(true);
      await Promise.all([fetchUserTrips('upcoming'), fetchUserTrips('past')]);
      setIsLoading(false);
    };

    loadAllTrips();
  }, [navigate]);

  const handleTripCancellation = (index) => {
    if (activeTab === 'upcoming') {
      setUpcomingTrips(upcomingTrips.filter((_, i) => i !== index));
    }
  };

  const displayTrips = activeTab === 'upcoming' ? upcomingTrips : pastTrips;

  const handleGoBack = () => {
    navigate('/');
  };

  const handleAccountClick = () => {
    navigate('/profile'); // Assuming you have a route for the user's profile/account
  };

  return (
    <div className="journey-details-container">
      {/* Header Section */}
      <div className="journey-details-header">
        <button className="journey-details-back-button" onClick={handleGoBack}>
          <ArrowLeft size={23} color="#374151" />
        </button>
        <div className="journey-details-title-icon-wrapper">
          <Train size={24} color="#fb923c" />
        </div>
        {/* Account Icon - Positioned at the end */}
        <button className="journey-details-account-button" onClick={handleAccountClick}>
          <User size={23} color="#374151" />
        </button>
      </div>

      {/* Tab Navigation for Trip Categories */}
      <div className="journey-details-tab-navigation">
        <button
          onClick={() => setActiveTab('upcoming')}
          className={`journey-details-tab-button ${activeTab === 'upcoming' ? 'active' : ''}`}
        >
          Upcoming Trips
        </button>
        <button
          onClick={() => setActiveTab('past')}
          className={`journey-details-tab-button ${activeTab === 'past' ? 'active' : ''}`}
        >
          Past Trips
        </button>
      </div>

      {/* Scrollable Content Area for Trip Cards */}
      <div className="journey-details-scroll-content">
        {isLoading ? (
          <p className="journey-details-message">Loading your journey details...</p>
        ) : error ? (
          <p className="journey-details-message error">{error}</p>
        ) : displayTrips.length === 0 ? (
          <p className="journey-details-message">No {activeTab} trips found.</p>
        ) : (
          displayTrips.map((tripData, index) => (
            <div key={index} className="journey-details-card">
              {/* Train Information Header */}
              <div className="journey-details-card-header">
                <h2 className="journey-details-train-name">
                  {tripData.trainName}
                </h2>
                <div className="journey-details-estimated-bookings">
                  <Users size={16} style={{ marginRight: '4px' }} />
                  <span>
                    {tripData.estimatedBookings}+ users are trying to book ticket(s)
                  </span>
                </div>
              </div>

              {/* Journey Route and Times */}
              <div className="journey-details-route-info">
                {/* Departure Details */}
                <div className="journey-details-station-block">
                  <div className="journey-details-label">Departure</div>
                  <div className="journey-details-station-name">
                    {tripData.departureStation}
                  </div>
                  <div className="journey-details-time">
                    {tripData.departureTime}
                  </div>
                </div>

                {/* Duration and Arrow */}
                <div className="journey-details-duration-arrow">
                  <ArrowRight size={20} color="#059669" className="journey-details-arrow-icon" />
                  <div className="journey-details-duration">
                    {tripData.journeyDuration}
                  </div>
                </div>

                {/* Arrival Details */}
                <div className="journey-details-station-block arrival">
                  <div className="journey-details-label">Arrival</div>
                  <div className="journey-details-station-name">
                    {tripData.arrivalStation}
                  </div>
                  <div className="journey-details-time">
                    {tripData.arrivalTime}
                  </div>
                </div>
              </div>

              {/* Booking Specifics */}
              <div className="journey-details-booking-summary">
                <div className="journey-details-summary-item">
                  <span className="journey-details-label-text">PNR:</span>
                  <span className="journey-details-value-text">{tripData.pnrNumber}</span>
                </div>
                <div className="journey-details-summary-item">
                  <span className="journey-details-label-text">Fare:</span>
                  <span className="journey-details-fare-text">{tripData.ticketFare}</span>
                </div>
              </div>

              {/* Action/Status Button */}
              <div
                className={`journey-details-status-button ${activeTab === 'upcoming' ? 'cancellable' : 'non-cancellable'}`}
                onClick={activeTab === 'upcoming' ? () => handleTripCancellation(index) : undefined}
              >
                {activeTab === 'past' ? 'NON CANCELLABLE' : 'CANCEL'}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default JourneyDetails;