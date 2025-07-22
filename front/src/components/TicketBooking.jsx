import React, { useState, useEffect } from 'react';
import { useLocation,Link, useNavigate } from 'react-router-dom';
import { FaExchangeAlt } from 'react-icons/fa';
import axios from 'axios';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faRightLeft } from '@fortawesome/free-solid-svg-icons';
// import { route } from '../../../backend/search';
const backend_url = process.env.REACT_APP_BACKEND_URL;


const TicketBooking = () => {
    const location = useLocation();
    const { fromStation: initialFrom, toStation: initialTo, journey_date } = location.state || {};
    const [journeyDate, setJourneyDate] = useState(journey_date || '');
    const [routeId, setRouteId] = useState('');
    const [fromStation, setFromStation] = useState(initialFrom);
    const [toStation, setToStation] = useState(initialTo);
    const navigate=useNavigate();
    const [trains, setTrains] = useState([]);

    const [dateRange, setDateRange] = useState([]);
    const [selectedIndex, setSelectedIndex] = useState(0);



  console.log(journeyDate);




// select date
    useEffect(() => {
    const today = new Date();
    const dates = [];

    for (let i = 0; i <11; i++) {
      const date = new Date(today);
      date.setDate(today.getDate() + i); // today + i

      const day = date.toLocaleDateString('en-US', { weekday: 'short' }); // e.g., Mon
      const label = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }); // e.g., Jul 5

      dates.push({
        day,
        date: label,
        raw: date.toISOString().split('T')[0], // Optional: 2025-07-05
      });
    }

    setDateRange(dates);
    setSelectedIndex(0); // Select today by default
  }, []);

 const handleSelect = (index) => {
  setSelectedIndex(index);
  const selectedDate = dateRange[index].raw;
  setJourneyDate(selectedDate);
};




 const handleSwap = () => {
  setFromStation(toStation);
  setToStation(fromStation);
};



// fetch data
 useEffect(() => {
    const fetchTrainData = async () => {
      try {
        const response = await axios.post(`${backend_url}/service/search`, {
          source_station: fromStation,
          destination_station: toStation,
          journey_date: journeyDate,
        }); 


        response.data.trains.forEach(element => {
          const trimmedTrainName = element.train_name.split(' (')[0];
          element.train_name = trimmedTrainName;
        });

        setTrains(response.data.trains);
        setJourneyDate(response.data.journey_date);
        setRouteId(response.data.route_id);
        // console.log(response.data.trains);
        // console.log(response.data.journey_date);
        // console.log(response.data.route_id);
      } catch (err) {
        // Handle errors
        console.error('Error fetching data:', err);
      }
    };

    fetchTrainData();
}, [fromStation, toStation, journeyDate]);


 
  useEffect(() => {
    // Remove any height restrictions from parent elements
    const body = document.body;
    const html = document.documentElement;
    const app = document.getElementById('root') || document.querySelector('#app');
    
    // Store original styles
    const originalBodyStyle = body.style.cssText;
    const originalHtmlStyle = html.style.cssText;
    const originalAppStyle = app ? app.style.cssText : '';
    
    // Apply unrestricted scrolling styles
    body.style.cssText = `
      margin: 0;
      padding: 0;
      box-sizing: border-box;
      overflow-x: hidden;
      overflow-y: visible;
      height: auto !important;
      min-height: auto !important;
      max-height: none !important;
    `;
    
    html.style.cssText = `
      margin: 0;
      padding: 0;
      box-sizing: border-box;
      overflow-x: hidden;
      overflow-y: visible;
      height: auto !important;
      min-height: auto !important;
      max-height: none !important;
    `;

    if (app) {
      app.style.cssText = `
        height: auto !important;
        min-height: auto !important;
        max-height: none !important;
        overflow: visible !important;
      `;
    }

    // Cleanup function to restore original styles
    return () => {
      body.style.cssText = originalBodyStyle;
      html.style.cssText = originalHtmlStyle;
      if (app) app.style.cssText = originalAppStyle;
    };
  }, []);



    const handleBooking = (seatClass,train) => {
      const matchedCoaches = [];
      const dummyCoach = [];

    // Filter through coaches and store the ones that match seatClass
      train.coaches.forEach(coach => {
        dummyCoach.push(coach.coach_type);
        if (coach.coach_type.toLowerCase() === seatClass.toLowerCase()) {
          matchedCoaches.push(coach);  // Push matched coaches into the array
        }
      });

      console.log(dummyCoach);
        //console.log(train.coaches);
        console.log(matchedCoaches);
        console.log(journeyDate);
   
    // Here you can implement the booking logic
    navigate('/buy-ticket',{
      state:{
        departure_time:train.departure_time,
        journey_duration:train.journey_duration,
        arrival_time:train.arrival_time,
        coaches:matchedCoaches,
        train_name:train.train_name,
        train_id:train.train_id,
        seatClass:seatClass,
        fromStation:fromStation,
        toStation:toStation,
        dummyCoach:dummyCoach,
        journey_date: journeyDate,
        route_id: routeId,
      }
      
    });
   // console.log(train);
   // console.log(`Booking seat class: ${seatClass}`);
    //alert(`Booking ${seatClass.class_name} class with ${seatClass.available_seats} available seats at ৳${seatClass.total_cost}`);
  };

  return (
    <div style={{ 
      fontFamily: 'Arial, sans-serif',
      width: '100%',
      margin: '0',
      padding: '0',
      boxSizing: 'border-box',
      backgroundColor: '#f5f5f5'
    }}>
      
      {/* Date Selector Section */}
  <div style={{
      backgroundColor: '#fff',
      padding: '20px 0',
      borderBottom: '1px solid #e0e0e0',
      marginBottom: '20px'
    }}>
      <div style={{
        maxWidth: '1200px',
        margin: '0 auto',
        padding: '0 20px'
      }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          overflowX: 'auto',
          padding: '10px 0'
        }}>
          {/* Optional scroll/arrow buttons */}
          <button style={{
            background: 'none',
            border: 'none',
            fontSize: '20px',
            color: '#666',
            cursor: 'pointer',
            padding: '10px',
            borderRadius: '50%',
            minWidth: '40px',
            minHeight: '40px'
          }}>
            &#8249;
          </button>

          {dateRange.map((item, index) => (
            <div
              key={index}
              onClick={() => handleSelect(index)}
              style={{
                padding: '15px 20px',
                borderRadius: '12px',
                backgroundColor: selectedIndex === index ? '#4285f4' : '#f8f9fa',
                color: selectedIndex === index ? 'white' : '#666',
                textAlign: 'center',
                cursor: 'pointer',
                minWidth: '80px',
                fontSize: '14px',
                fontWeight: selectedIndex === index ? 'bold' : 'normal',
                transition: 'all 0.3s ease'
              }}
            >
              <div style={{ marginBottom: '5px' }}>{item.day}</div>
              <div style={{ fontWeight: 'bold' }}>{item.date}</div>
            </div>
          ))}
        </div>
      </div>
    </div>

      {/* Search Interface Section */}
      <div style={{
        backgroundColor: '#fff',
        padding: '30px 0',
        borderBottom: '1px solid #e0e0e0',
        marginBottom: '30px'
      }}>
        <div style={{
          maxWidth: '1200px',
          margin: '0 auto',
          padding: '0 20px'
        }}>
          <div style={{
            display: 'flex',
            alignItems: 'end',
            gap: '20px',
            flexWrap: 'wrap'
          }}>
            {/* From Field */}
            <div style={{flex: '1', minWidth: '200px'}}>
              <label style={{
                display: 'block',
                fontSize: '12px',
                color: '#666',
                marginBottom: '8px',
                textTransform: 'uppercase',
                letterSpacing: '0.5px',
                fontWeight: '600'
              }}>From</label>
              <div style={{
                padding: '15px 20px',
                border: '2px solid #e0e0e0',
                borderRadius: '8px',
                backgroundColor: '#fff',
                fontSize: '18px',
                fontWeight: 'bold',
                color: '#333',
                position: 'relative'
              }}>
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px'
                }}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#4285f4" strokeWidth="2">
                    <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/>
                    <circle cx="12" cy="10" r="3"/>
                  </svg>
                  {fromStation || 'Shenzhen'}
                </div>
              </div>
            </div>

          {/* Swap Button */}
              <div style={{ paddingBottom: '5px' }}>
                <button
                  style={{
                    backgroundColor: '#4285f4',
                    border: 'none',
                    width: '50px',
                    height: '50px',
                    borderRadius: '50%',
                    color: 'white',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '18px',
                    transition: 'all 0.3s ease',
                    transition: 'transform 0.1s ease-in, background-color 0.15s ease-in',
                  }}
                    onClick={handleSwap}
                  onMouseEnter={(e) => {
                    e.target.style.backgroundColor = '#357ae8';  // Slightly darker blue on hover
                    e.target.style.transform = 'scale(1.1)';  // Slightly enlarge on hover
                  }}
                  onMouseLeave={(e) => {
                    e.target.style.backgroundColor = '#4285f4';  // Revert to original blue
                    e.target.style.transform = 'scale(1)';  // Revert size
                  }}
                >
                  <FontAwesomeIcon icon={faRightLeft} size="lg" />
                </button>
              </div>

            {/* To Field */}
            <div style={{flex: '1', minWidth: '200px'}}>
              <label style={{
                display: 'block',
                fontSize: '12px',
                color: '#666',
                marginBottom: '8px',
                textTransform: 'uppercase',
                letterSpacing: '0.5px',
                fontWeight: '600'
              }}>To</label>
              <div style={{
                padding: '15px 20px',
                border: '2px solid #e0e0e0',
                borderRadius: '8px',
                backgroundColor: '#fff',
                fontSize: '18px',
                fontWeight: 'bold',
                color: '#333',
                position: 'relative'
              }}>
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px'
                }}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#4285f4" strokeWidth="2">
                    <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/>
                    <circle cx="12" cy="10" r="3"/>
                  </svg>
                  {toStation || 'Beijing'}
                </div>
              </div>
            </div>

            {/* Departure Time */}
            <div style={{flex: '1', minWidth: '180px'}}>
              <label style={{
                display: 'block',
                fontSize: '12px',
                color: '#666',
                marginBottom: '8px',
                textTransform: 'uppercase',
                letterSpacing: '0.5px',
                fontWeight: '600'
              }}>Departure Time</label>
              <div style={{
                padding: '15px 20px',
                border: '2px solid #e0e0e0',
                borderRadius: '8px',
                backgroundColor: '#fff',
                fontSize: '16px',
                fontWeight: '600',
                color: '#333'
              }}>
                Fri, Jul 4
              </div>
            </div>


            {/* Search Button */}
            <div style={{paddingBottom: '5px'}}>
              <button style={{
                backgroundColor: '#4285f4',
                border: 'none',
                padding: '15px 30px',
                borderRadius: '8px',
                color: 'white',
                fontSize: '16px',
                fontWeight: '600',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                transition: 'all 0.3s ease',
                boxShadow: '0 4px 12px rgba(66, 133, 244, 0.3)'
              }}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="11" cy="11" r="8"/>
                  <path d="m21 21-4.35-4.35"/>
                </svg>
                Search
              </button>
            </div>
          </div>

          {/* High speed only checkbox */}
          <div style={{
            marginTop: '20px',
            display: 'flex',
            alignItems: 'center',
            gap: '10px'
          }}>
            <input type="checkbox" id="highSpeed" style={{
              width: '18px',
              height: '18px',
              accentColor: '#4285f4'
            }} />
            <label htmlFor="highSpeed" style={{
              fontSize: '14px',
              color: '#666',
              cursor: 'pointer'
            }}>
              High speed only
            </label>
          </div>
        </div>
      </div>
     
      <div style={{
        maxWidth: '1200px', // Increased from 800px to 1200px
        margin: '0 auto',
        width: '100%',
        padding: '0 20px',
        paddingBottom: '100px' // Extra space at bottom
      }}>
        {trains.length === 0 ? (
          <div style={{ 
            textAlign: 'center', 
            padding: '60px', // Increased padding
            backgroundColor: '#fff',
            borderRadius: '16px', // Increased border radius
            boxShadow: '0 6px 12px rgba(0,0,0,0.1)' // Enhanced shadow
          }}>
            <p style={{ fontSize: '20px', color: '#666' }}>Loading trains...</p>
          </div>
        ) : 
        
        
        
        
        (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '30px' }}> {/* Increased gap */}
            {trains.map((train, index) => (
              <div key={index} style={{ 
                border: '3px solid #4a90e2', // Increased border width
                borderRadius: '16px', // Increased border radius
                padding: '35px', // Increased padding
                backgroundColor: '#fff',
                boxShadow: '0 8px 16px rgba(0,0,0,0.12)', // Enhanced shadow
                width: '100%',
                boxSizing: 'border-box',
                minHeight: '400px' // Added minimum height
              }}>
                <header style={{ textAlign: 'center', marginBottom: '30px' }}> {/* Increased margin */}
                  <h1 style={{ color: '#e74c3c', fontSize: '36px', margin: '0 0 12px 0', fontWeight: 'bold' }}> {/* Increased font size */}
                    {train.train_name || `Train ${index + 1}`}({train.train_id})
                  </h1>
                  
                <Link to={`/train-details?name=${encodeURIComponent(train.train_name)}&id=${train.train_id}`} 
                  state={{ journey_duration: train.journey_duration}}
                      style={{ 
                        color: '#4a90e2', 
                        fontSize: '18px', // Increased font size
                        textDecoration: 'underline',
                        cursor: 'pointer'
                      }}>
                  Train Details
                </Link>
                </header>
              
                <section style={{ 
                  backgroundColor: '#f8f9fa', 
                  padding: '30px', // Increased padding
                  borderRadius: '12px', // Increased border radius
                  marginBottom: '30px', // Increased margin
                  border: '2px solid #e9ecef' // Increased border width
                }}>
                  <div style={{ 
                    display: 'flex', 
                    alignItems: 'center', 
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: '25px' // Increased gap
                  }}>
                    <div style={{ flex: '1', minWidth: '180px', textAlign: 'center' }}> {/* Increased min width */}
                      <p style={{ margin: '0 0 12px 0', fontSize: '16px', color: '#666' }}><strong>Departure:</strong></p> {/* Increased font size */}
                      <h2 style={{ 
                        margin: '0 0 12px 0', 
                        fontSize: '24px', // Increased font size
                        fontWeight: 'bold', 
                        color: '#2c5282' 
                      }}>{fromStation}</h2>
                      <p style={{ margin: 0, fontSize: '16px', color: '#333' }}> {/* Increased font size */}
                        {train.departure_time || '08:05 AM'}
                      </p>
                    </div>
                    
                    <div style={{ 
                      display: 'flex', 
                      flexDirection: 'column', 
                      alignItems: 'center',
                      minWidth: '120px' // Increased min width
                    }}>
                      <div style={{ 
                        fontSize: '32px', // Increased font size
                        color: '#4a90e2',
                        marginBottom: '12px' // Increased margin
                      }}>
                        →
                      </div>
                      <div style={{ textAlign: 'center' }}>
                        <p style={{ 
                          margin: 0, 
                          fontSize: '14px', 
                          color: '#f39c12',
                          fontWeight: 'bold'
                        }}>Duration: {train.journey_duration || '10h 50m'}</p>
                      </div>
                    </div>
                    
                    <div style={{ flex: '1', minWidth: '180px', textAlign: 'center' }}> {/* Increased min width */}
                      <p style={{ margin: '0 0 12px 0', fontSize: '16px', color: '#666' }}><strong>Arrival:</strong></p> {/* Increased font size */}
                      <h2 style={{ 
                        margin: '0 0 12px 0', 
                        fontSize: '24px', // Increased font size
                        fontWeight: 'bold', 
                        color: '#2c5282' 
                      }}>{toStation}</h2>
                      <p style={{ margin: 0, fontSize: '16px', color: '#333' }}> {/* Increased font size */}
                        {train.arrival_time || '06:55 PM'}
                      </p>
                    </div>
                  </div>
                </section>
                
                <section>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}> {/* Increased gap */}
                    {/* Check if train has seat classes data */}
                   
                    {train.seat_summary_by_coach_type && train.seat_summary_by_coach_type.length > 0 ? (
                      train.seat_summary_by_coach_type.map((seatClass, seatIndex) => (
                        <div key={seatIndex} style={{ 
                          display: 'flex', 
                          justifyContent: 'space-between', 
                          alignItems: 'center',
                          padding: '20px 25px', // Increased padding
                          backgroundColor: '#fff',
                          border: '2px solid #e9ecef', // Increased border width
                          borderRadius: '12px', // Increased border radius
                          boxShadow: '0 4px 8px rgba(0,0,0,0.1)', // Enhanced shadow
                          flexWrap: 'wrap',
                          gap: '15px', // Increased gap
                          minHeight: '80px' // Added minimum height
                        }}>
                          <div style={{ flex: '1', minWidth: '150px' }}> {/* Increased min width */}
                            <span style={{ fontWeight: 'bold', fontSize: '18px', color: '#333' }}> {/* Increased font size */}
                              {seatClass.coach_type.toUpperCase() ||  'Class Name'}
                            </span>
                            <p style={{ margin: '8px 0 0 0', fontSize: '16px', color: '#006400' }}> {/* Increased font size and margin */}
                               Available Tickets: {seatClass.seats|| 0}
                            </p>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}> {/* Increased gap */}
                            <span style={{ fontSize: '22px', fontWeight: 'bold', color: '#006400' }}> {/* Increased font size */}
                              ৳{seatClass.price || seatClass.fare || 0}
                            </span>
                            <button style={{
                              backgroundColor: '#006400',
                              color: 'white',
                              border: 'none',
                              padding: '12px 20px', // Increased padding
                              borderRadius: '8px', // Increased border radius
                              cursor: 'pointer',
                              fontSize: '16px', // Increased font size
                              fontWeight: 'bold',
                              whiteSpace: 'nowrap',
                              minWidth: '100px' // Added minimum width
                            }}
                             onClick={() => handleBooking(seatClass.coach_type.toUpperCase(),train)} 
                            >Book Now</button>
                          </div>
                        </div>
                      ))
                    ) : (
                      // Fallback with default seat classes if no seat class data (with increased sizes)
                      <>
                        <div style={{ 
                          display: 'flex', 
                          justifyContent: 'space-between', 
                          alignItems: 'center',
                          padding: '20px 25px', // Increased padding
                          backgroundColor: '#fff',
                          border: '2px solid #e9ecef', // Increased border width
                          borderRadius: '12px', // Increased border radius
                          boxShadow: '0 4px 8px rgba(0,0,0,0.1)', // Enhanced shadow
                          flexWrap: 'wrap',
                          gap: '15px', // Increased gap
                          minHeight: '80px' // Added minimum height
                        }}>
                          <div style={{ flex: '1', minWidth: '150px' }}> {/* Increased min width */}
                            <span style={{ fontWeight: 'bold', fontSize: '18px', color: '#333' }}>AC CABIN</span> {/* Increased font size */}
                            <p style={{ margin: '8px 0 0 0', fontSize: '16px', color: '#006400' }}>Available Tickets: 8</p> {/* Increased font size */}
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}> {/* Increased gap */}
                            <span style={{ fontSize: '22px', fontWeight: 'bold', color: '#006400' }}>৳1950</span> {/* Increased font size */}
                            <button style={{
                              backgroundColor: '#006400',
                              color: 'white',
                              border: 'none',
                              padding: '12px 20px', // Increased padding
                              borderRadius: '8px', // Increased border radius
                              cursor: 'pointer',
                              fontSize: '16px', // Increased font size
                              fontWeight: 'bold',
                              minWidth: '100px' // Added minimum width
                            }}>Book Now</button>
                          </div>
                        </div>

                        <div style={{ 
                          display: 'flex', 
                          justifyContent: 'space-between', 
                          alignItems: 'center',
                          padding: '20px 25px', // Increased padding
                          backgroundColor: '#fff',
                          border: '2px solid #e9ecef', // Increased border width
                          borderRadius: '12px', // Increased border radius
                          boxShadow: '0 4px 8px rgba(0,0,0,0.1)', // Enhanced shadow
                          flexWrap: 'wrap',
                          gap: '15px', // Increased gap
                          minHeight: '80px' // Added minimum height
                        }}>
                          <div style={{ flex: '1', minWidth: '150px' }}> {/* Increased min width */}
                            <span style={{ fontWeight: 'bold', fontSize: '18px', color: '#333' }}>SNIGDHA</span> {/* Increased font size */}
                            <p style={{ margin: '8px 0 0 0', fontSize: '16px', color: '#006400' }}>Available Tickets: 21</p> {/* Increased font size */}
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}> {/* Increased gap */}
                            <span style={{ fontSize: '22px', fontWeight: 'bold', color: '#006400' }}>৳1334</span> {/* Increased font size */}
                            <button style={{
                              backgroundColor: '#006400',
                              color: 'white',
                              border: 'none',
                              padding: '12px 20px', // Increased padding
                              borderRadius: '8px', // Increased border radius
                              cursor: 'pointer',
                              fontSize: '16px', // Increased font size
                              fontWeight: 'bold',
                              minWidth: '100px' // Added minimum width
                            }}>Book Now</button>
                          </div>
                        </div>
                        
                        <div style={{ 
                          display: 'flex', 
                          justifyContent: 'space-between', 
                          alignItems: 'center',
                          padding: '20px 25px', // Increased padding
                          backgroundColor: '#fff',
                          border: '2px solid #e9ecef', // Increased border width
                          borderRadius: '12px', // Increased border radius
                          boxShadow: '0 4px 8px rgba(0,0,0,0.1)', // Enhanced shadow
                          flexWrap: 'wrap',
                          gap: '15px', // Increased gap
                          minHeight: '80px' // Added minimum height
                        }}>
                          <div style={{ flex: '1', minWidth: '150px' }}> {/* Increased min width */}
                            <span style={{ fontWeight: 'bold', fontSize: '18px', color: '#333' }}>S. CHAIR</span> {/* Increased font size */}
                            <p style={{ margin: '8px 0 0 0', fontSize: '16px', color: '#006400' }}>Available Tickets: 109</p> {/* Increased font size */}
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}> {/* Increased gap */}
                            <span style={{ fontSize: '22px', fontWeight: 'bold', color: '#006400' }}>৳695</span> {/* Increased font size */}
                            <button style={{
                              backgroundColor: '#006400',
                              color: 'white',
                              border: 'none',
                              padding: '12px 20px', // Increased padding
                              borderRadius: '8px', // Increased border radius
                              cursor: 'pointer',
                              fontSize: '16px', // Increased font size
                              fontWeight: 'bold',
                              minWidth: '100px' // Added minimum width
                            }}>Book Now</button>
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                </section>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default TicketBooking;