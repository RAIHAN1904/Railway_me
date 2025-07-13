import React, { useEffect, useState } from 'react';
import { Users, ArrowRight, ArrowLeft, Train } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

const TrainBookingUI = () => {
  const navigate=useNavigate();
  const [activeTab, setActiveTab] = useState('past');
 const [upcomingTrips, setUpcomingTrips] = useState([]);
 const [pastTrips, setPastTrips] = useState([]);


    const formatTime = (dateString, timeString) => {
    const date = new Date(dateString);
    const [h, m] = timeString.split(':');
    date.setHours(Number(h));
    date.setMinutes(Number(m));
    const day = date.getDate().toString().padStart(2, '0');
    const month = date.toLocaleString('en-US', { month: 'short' }).toUpperCase();
    const time = date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });
    return `${day} ${month} ${time}`;
  };

  const generatePNR = () => {
    return Math.random().toString(36).substring(2, 6).toUpperCase() +
          Math.random().toString(36).substring(2, 6).toUpperCase();
  };

  const formatDuration = (durationStr) => {
    const [h, m] = durationStr.split(':'); // ignore seconds
    return `${h}h ${m}m`;
  };

  const convertToTrip = (trip) => ({
    name: trip.train_name,
    usersBooking: 0,
    departure: {
      station: trip.from_station.toUpperCase(),
      time: formatTime(trip.journey_date, trip.departure_time)
    },
    arrival: {
      station: trip.to_station.toUpperCase(),
      time: formatTime(trip.arrival_date, trip.arrival_time)
    },
    duration: formatDuration(trip.duration),
    pnr: trip.prn || 'null',
    fare: `৳${parseFloat(trip.fare).toFixed(2)}`
  });


  useEffect(() => {
    const passenger_id = Number(localStorage.getItem('passengerId'));

    const fetchData = async () => {
      try {
        const res = await axios.get(`http://localhost:8080/service/upcoming/${passenger_id}`);
        console.log(res);
        const formattedTrips = res.data.map(convertToTrip);
        setUpcomingTrips(formattedTrips);
      } catch (err) {
        console.log("journeyDetails error:", err);
      }
    };

    fetchData(); // <- Call the function here
  }, []);



 useEffect(() => {
    const passenger_id = Number(localStorage.getItem('passengerId'));

    const fetchData = async () => {
      try {
        const res = await axios.get(`http://localhost:8080/service/${passenger_id}`);
        //console.log(res);
        const formattedTrips = res.data.map(convertToTrip);
        setPastTrips(formattedTrips);
      } catch (err) {
        console.log("journeyDetails error:", err);
      }
    };

    fetchData(); // <- Call the function here
  }, []);

 

  const handleCancelTrip = (index) => {
    if (activeTab === 'upcoming') {
      setUpcomingTrips(upcomingTrips.filter((_, i) => i !== index));
    } else {
      setPastTrips(pastTrips.filter((_, i) => i !== index));
    }
  };

  const currentTrips = activeTab === 'upcoming' ? upcomingTrips : pastTrips;

  const containerStyle = {
    width: '100%',
    maxWidth: '800px',
    margin: '0 auto',
    height: '100vh',
    backgroundColor: '#f3f4f6',
    overflow: 'hidden',
    display: 'flex',
    flexDirection: 'column'
  };

  const headerStyle = {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '20px 40px 0 40px',
    position: 'relative',
    flexShrink: 0
  };

  const backButtonStyle = {
    backgroundColor: 'white',
    border: 'none',
    borderRadius: '50%',
    width: '40px',
    height: '40px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
    boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
  };

  const headerTitleStyle = {
    position: 'absolute',
    left: '50%',
    transform: 'translateX(-50%)',
    display: 'flex',
    alignItems: 'center',
    gap: '8px'
  };

  const tabContainerStyle = {
    display: 'flex',
    margin: '20px 40px 0 40px',
    backgroundColor: 'white',
    borderRadius: '50px',
    padding: '4px',
    boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
    flexShrink: 0
  };

  const tabButtonStyle = (isActive) => ({
    flex: 1,
    padding: '8px 16px',
    borderRadius: '50px',
    fontSize: '14px',
    fontWeight: '500',
    border: 'none',
    cursor: 'pointer',
    backgroundColor: isActive ? '#fb923c' : 'transparent',
    color: isActive ? 'white' : '#6b7280'
  });

  const scrollableContentStyle = {
    flex: 1,
    overflow: 'auto',
    padding: '40px',
    paddingTop: '10px'
  };

  const cardStyle = {
    backgroundColor: 'white',
    width:'600px',
    borderRadius: '8px',
    boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
    padding: '40px',
    marginBottom: '20px'
  };

  const trainHeaderStyle = {
    marginBottom: '16px'
  };

  const trainNameStyle = {
    fontSize: '16px',
    fontWeight: '600',
    color: '#fb923c',
    marginBottom: '8px'
  };

  const usersBookingStyle = {
    display: 'flex',
    alignItems: 'center',
    color: '#059669',
    fontSize: '14px'
  };

  const journeyContainerStyle = {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: '16px'
  };

  const stationStyle = {
    textAlign: 'left'
  };

  const arrivalStationStyle = {
    textAlign: 'right'
  };

  const labelStyle = {
    fontSize: '12px',
    color: '#6b7280',
    marginBottom: '4px'
  };

  const stationNameStyle = {
    fontSize: '16px',
    fontWeight: 'bold',
    color: '#059669',
    marginBottom: '4px'
  };

  const timeStyle = {
    fontSize: '14px',
    color: '#374151'
  };

  const arrowContainerStyle = {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    padding: '0 16px'
  };

  const durationStyle = {
    fontSize: '12px',
    color: '#6b7280',
    textAlign: 'center'
  };

  const detailsRowStyle = {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '16px',
    fontSize: '14px'
  };

  const detailItemStyle = {
    display: 'flex',
    alignItems: 'center'
  };

  const labelTextStyle = {
    color: '#6b7280',
    marginRight: '8px'
  };

  const valueTextStyle = {
    fontWeight: '500',
    color: '#374151'
  };

  const fareTextStyle = {
    fontWeight: 'bold',
    color: '#374151'
  };

  const statusStyle = {
    textAlign: 'center',
    color: '#ec4899',
    fontSize: '14px',
    fontWeight: '500',
    cursor: 'pointer',
    padding: '8px 16px',
    borderRadius: '4px',
    transition: 'background-color 0.2s',
    userSelect: 'none'
  };

  const handleBackButton=()=>{
    navigate('/');
  }

  return (
    <div style={containerStyle}>
      {/* Fixed Header */}
      <div style={headerStyle}>
        <button style={backButtonStyle} onClick={handleBackButton}>
          <ArrowLeft size={23} color="#374151" />
        </button>
        <div style={headerTitleStyle}>
          <Train size={24} color="#fb923c" />
        </div>
      </div>

      {/* Fixed Tab Navigation */}
      <div style={tabContainerStyle}>
        <button
          onClick={() => setActiveTab('upcoming')}
          style={tabButtonStyle(activeTab === 'upcoming')}
        >
          Upcoming Trips
        </button>
        <button
          onClick={() => setActiveTab('past')}
          style={tabButtonStyle(activeTab === 'past')}
        >
          Past Trips
        </button>
      </div>

      {/* Scrollable Content Area */}
      <div style={scrollableContentStyle}>
        {currentTrips.map((trainData, index) => (
          <div key={index} style={cardStyle}>
            {/* Train Header */}
            <div style={trainHeaderStyle}>
              <h2 style={trainNameStyle}>
                {trainData.name}
              </h2>
              <div style={usersBookingStyle}>
                <Users size={16} style={{ marginRight: '4px' }} />
                <span>
                  {trainData.usersBooking}+ users are trying to book ticket(s)
                </span>
              </div>
            </div>

            {/* Journey Details */}
            <div style={journeyContainerStyle}>
              {/* Departure */}
              <div style={stationStyle}>
                <div style={labelStyle}>Departure</div>
                <div style={stationNameStyle}>
                  {trainData.departure.station}
                </div>
                <div style={timeStyle}>
                  {trainData.departure.time}
                </div>
              </div>

              {/* Duration Arrow */}
              <div style={arrowContainerStyle}>
                <ArrowRight size={20} color="#059669" style={{ marginBottom: '4px' }} />
                <div style={durationStyle}>
                  {trainData.duration}
                </div>
              </div>

              {/* Arrival */}
              <div style={arrivalStationStyle}>
                <div style={labelStyle}>Arrival</div>
                <div style={stationNameStyle}>
                  {trainData.arrival.station}
                </div>
                <div style={timeStyle}>
                  {trainData.arrival.time}
                </div>
              </div>
            </div>

            {/* Booking Details */}
            <div style={detailsRowStyle}>
              <div style={detailItemStyle}>
                <span style={labelTextStyle}>PNR:</span>
                <span style={valueTextStyle}>{trainData.pnr}</span>
              </div>
              <div style={detailItemStyle}>
                <span style={labelTextStyle}>Fare:</span>
                <span style={fareTextStyle}>{trainData.fare}</span>
              </div>
            </div>

            {/* Status */}
            <div 
              style={statusStyle}
              onClick={activeTab === 'upcoming' ? () => handleCancelTrip(index) : undefined}
              onMouseEnter={(e) => {
                if (activeTab === 'upcoming') {
                  e.target.style.backgroundColor = '#fef2f2';
                }
              }}
              onMouseLeave={(e) => {
                if (activeTab === 'upcoming') {
                  e.target.style.backgroundColor = 'transparent';
                }
              }}
            >
              {activeTab === 'past' ? 'NON CANCELLABLE' : 'CANCEL'}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default TrainBookingUI;