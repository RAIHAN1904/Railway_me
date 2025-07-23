import React, { useEffect, useState } from 'react';
import { Users, ArrowRight, ArrowLeft, Train, User, XCircle, CheckCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import './MyTicketsPage.css'; // Ensure this CSS file is in the same directory as this component

const backend_url = process.env.REACT_APP_BACKEND_URL;

// Custom JWT decode function to avoid external library dependency issues
const decodeJwtToken = (token) => {
  try {
    const base64Url = token.split('.')[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(atob(base64).split('').map(function(c) {
      return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
    }).join(''));
    return JSON.parse(jsonPayload);
  } catch (e) {
    console.error("Error decoding JWT token manually:", e);
    return null;
  }
};

const MyTicketsPage = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('upcoming');
  const [upcomingTrips, setUpcomingTrips] = useState([]);
  const [pastTrips, setPastTrips] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  // Removed showConfirmationModal and ticketToCancel states
  const [message, setMessage] = useState(null); // For success/error messages
  const [messageType, setMessageType] = useState(''); // 'success' or 'error'

  // Helper function to format date and time strings from the API
  const formatDateTime = (dateTimeString) => {
    const [englishDateTime] = dateTimeString.split(',');
    const datePart = englishDateTime.substring(0, 10);
    const timePart = englishDateTime.substring(11).trim();

    const fullDate = new Date(`${datePart} ${timePart}`);

    const day = fullDate.getDate().toString().padStart(2, '0');
    const month = fullDate.toLocaleString('en-US', { month: 'short' }).toUpperCase();
    const year = fullDate.getFullYear();
    const time = fullDate.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });
    return `${day} ${month} ${time}`;
  };

  // Helper function to calculate duration between two date-time strings
  const calculateJourneyDuration = (journeyStart, journeyEnd) => {
    const [englishStart] = journeyStart.split(',');
    const [englishEnd] = journeyEnd.split(',');

    const startDate = new Date(englishStart);
    const endDate = new Date(englishEnd);

    const diffMs = endDate - startDate;

    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffMinutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));

    return `${diffHours}h ${diffMinutes}m`;
  };

  // Map API response data to a display-friendly format
  const mapApiTripToDisplayTrip = (trip) => {
    const [trainNameEnglish] = trip.train_name_number.split(',');
    const journeyDuration = calculateJourneyDuration(trip.journey_date_time, trip.arrival_date_time);

    return {
      ticketId: trip.ticket_id,
      trainName: trainNameEnglish.trim(),
      estimatedBookings: Math.floor(Math.random() * 50) + 10, // Random number for demo
      departureStation: trip.from_station.split(',')[0].toUpperCase(),
      departureTime: formatDateTime(trip.journey_date_time),
      arrivalStation: trip.to_station.split(',')[0].toUpperCase(),
      arrivalTime: formatDateTime(trip.arrival_date_time),
      journeyDuration: journeyDuration,
      pnrNumber: trip.pnr_number || 'N/A',
      fare: parseFloat(trip.fare.split(',')[0]),
      vat: parseFloat(trip.vat.split(',')[0]),
      serviceCharge: parseFloat(trip.service_charge.split(',')[0]),
      totalFare: parseFloat(trip.total_fare.split(',')[0]),
      ticketFare: `৳${parseFloat(trip.total_fare.split(',')[0]).toFixed(2)}`,
      passengerName: trip.passenger_name.split(',')[0],
      identificationType: trip.identification_type.split(',')[0],
      identificationNumber: trip.identification_number.split(',')[0],
      mobileNumber: trip.mobile_number.split(',')[0],
      coachSeatNames: trip.coach_seat_names,
      journeyDateTimeRaw: new Date(trip.journey_date_time.split(',')[0])
    };
  };

  const handleUserLogout = () => {
    localStorage.clear();
    navigate('/login');
  };

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      setError('You are not logged in. Please log in to view your trips.');
      setIsLoading(false);
      return;
    }

    let currentPassengerId = null;
    try {
      const decodedToken = decodeJwtToken(token);
      currentPassengerId = decodedToken.id;
    } catch (err) {
      console.error("Error decoding JWT token:", err);
      setError('Invalid session. Please log in again.');
      setIsLoading(false);
      handleUserLogout();
      return;
    }

    const fetchUserTrips = async () => {
      setError(null);
      setIsLoading(true);
      try {
        const response = await axios.get(`${backend_url}/profile/my-tickets`, {
          headers: {
            Authorization: `Bearer ${token}`
          }
        });

        const now = new Date();
        const processedTrips = response.data.map(mapApiTripToDisplayTrip);

        const upcoming = processedTrips.filter(trip => trip.journeyDateTimeRaw > now);
        const past = processedTrips.filter(trip => trip.journeyDateTimeRaw <= now);

        setUpcomingTrips(upcoming);
        setPastTrips(past);

      } catch (err) {
        console.error("Failed to fetch trips:", err);
        if (axios.isAxiosError(err) && err.response) {
          if (err.response.status === 401 || err.response.status === 403) {
            setError('Your session has expired. Please log in again.');
            handleUserLogout();
          } else {
            setError(`Failed to load trips: ${err.response.data.message || 'Server error.'}`);
          }
        } else {
          setError('Failed to load trips. Please check your network connection.');
        }
      } finally {
        setIsLoading(false);
      }
    };

    fetchUserTrips();
  }, [navigate]);

  // Function to directly send cancellation request
  const handleDirectCancellation = async (ticketId) => {
    const token = localStorage.getItem('token');
    if (!token) {
      setMessage('Authentication required to cancel ticket.');
      setMessageType('error');
      return;
    }

    try {
      const response = await axios.post(`${backend_url}/profile/cancel-ticket`, // Changed endpoint based on original backend code
        { ticket_id: ticketId },
        {
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        });

      if (response.status === 200) {
        setMessage('Ticket cancelled successfully!');
        setMessageType('success');
        // Remove the cancelled ticket from the upcoming trips list
        setUpcomingTrips(prevTrips => prevTrips.filter(trip => trip.ticketId !== ticketId));
      } else {
        setMessage(response.data.message || 'Ticket cancellation failed.');
        setMessageType('error');
      }
    } catch (err) {
      console.error("Error cancelling ticket:", err);
      if (axios.isAxiosError(err) && err.response) {
        setMessage(err.response.data.message || 'An error occurred during cancellation.');
      } else {
        setMessage('Network error or unexpected issue during cancellation.');
      }
      setMessageType('error');
    } finally {
      // Message will auto-hide after a few seconds
      setTimeout(() => setMessage(null), 5000);
    }
  };

  const handleGoBack = () => {
    navigate('/home');
  };

  const handleAccountClick = () => {
    navigate('/account');
  };

  const displayTrips = activeTab === 'upcoming' ? upcomingTrips : pastTrips;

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
          Upcoming Trips ({upcomingTrips.length})
        </button>
        <button
          onClick={() => setActiveTab('past')}
          className={`journey-details-tab-button ${activeTab === 'past' ? 'active' : ''}`}
        >
          Past Trips ({pastTrips.length})
        </button>
      </div>

      {/* Message Box */}
      {message && (
        <div className={`message-box ${messageType}`}>
          {messageType === 'success' ? <CheckCircle size={20} /> : <XCircle size={20} />}
          <span>{message}</span>
          <button onClick={() => setMessage(null)} className="message-close-button">X</button>
        </div>
      )}

      {/* Scrollable Content Area for Trip Cards */}
      <div className="journey-details-scroll-content">
        {isLoading ? (
          <p className="journey-details-message">Loading your journey details...</p>
        ) : error ? (
          <p className="journey-details-message error">{error}</p>
        ) : displayTrips.length === 0 ? (
          <p className="journey-details-message">No {activeTab} trips found.</p>
        ) : (
          displayTrips.map((tripData) => (
            <div key={tripData.ticketId} className="journey-details-card">
              {/* Train Information Header */}
              <div className="journey-details-card-header">
                <h2 className="journey-details-train-name">
                  {tripData.trainName}
                </h2>
                <div className="journey-details-estimated-bookings">
                  <Users size={16} style={{ marginRight: '4px' }} />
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

              {/* Passenger Details */}
              <div className="journey-details-passenger-details">
                <div className="journey-details-summary-item">
                  <span className="journey-details-label-text">Passenger:</span>
                  <span className="journey-details-value-text">{tripData.passengerName}</span>
                </div>
                <div className="journey-details-summary-item">
                  <span className="journey-details-label-text">Seats:</span>
                  <span className="journey-details-value-text">{tripData.coachSeatNames}</span>
                </div>
              </div>

              {/* Action/Status Button */}
              <button
                className={`journey-details-status-button ${activeTab === 'upcoming' ? 'cancellable' : 'non-cancellable'}`}
                onClick={activeTab === 'upcoming' ? () => handleDirectCancellation(tripData.ticketId) : undefined}
                disabled={activeTab !== 'upcoming'} // Disable button for past trips
              >
                {activeTab === 'past' ? 'NON CANCELLABLE' : 'CANCEL'}
              </button>
            </div>
          ))
        )}
      </div>
      {/* Removed Confirmation Modal JSX */}
    </div>
  );
};

export default MyTicketsPage;
