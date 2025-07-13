import React, { useState, useRef, useEffect } from 'react';
import axios from 'axios';
import { useLocation } from 'react-router-dom';

const PanchagarhExpress = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDay, setSelectedDay] = useState('Runs On');
  const [showScrollToTop, setShowScrollToTop] = useState(false);
  const stationsContainerRef = useRef(null);
  const pageContainerRef = useRef(null);
   const location = useLocation();
  const params = new URLSearchParams(location.search);

  const train_name = params.get('name');
  const train_id = params.get('id');
 const journey_duration = location.state?.journey_duration || 'N/A';
  
 const [stations ,setStations]=useState([]);
 

  const days = ['Runs On', 'Fri', 'Sat', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu'];
  


function transformTrainSchedule(inputData) {
  // Helper function to parse time duration string like "0h 23m" or "3h 1m"
  function parseDuration(durationStr) {
    if (!durationStr) return 0;
    const matches = durationStr.match(/(\d+)h\s*(\d+)m/);
    if (matches) {
      return parseInt(matches[1]) * 60 + parseInt(matches[2]);
    }
    return 0;
  }

  // Helper function to format minutes back to "Xh Ym" format
  function formatDuration(minutes) {
    if (minutes === 0) return "0";
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hours}h ${mins}m`;
  }

  // Helper function to add duration to time
  function addTimeAndDuration(timeStr, durationStr) {
    if (!timeStr || !durationStr || timeStr === "0") return "0";
    
    const [hours, minutes] = timeStr.split(':').map(Number);
    const durationMinutes = parseDuration(durationStr);
    
    const totalMinutes = hours * 60 + minutes + durationMinutes;
    const newHours = Math.floor(totalMinutes / 60) % 24;
    const newMins = totalMinutes % 60;
    
    return `${String(newHours).padStart(2, '0')}:${String(newMins).padStart(2, '0')}:00`;
  }

  // Helper function to calculate halt time (departure - arrival)
  function calculateHalt(arrivalTime, departureTime) {
    if (!arrivalTime || !departureTime || arrivalTime === "0" || departureTime === "0") return "0";
    
    const [arrHours, arrMins] = arrivalTime.split(':').map(Number);
    const [depHours, depMins] = departureTime.split(':').map(Number);
    
    const arrTotalMins = arrHours * 60 + arrMins;
    const depTotalMins = depHours * 60 + depMins;
    
    const haltMinutes = depTotalMins - arrTotalMins;
    return formatDuration(haltMinutes);
  }

  const result = [];

  for (let i = 0; i < inputData.length; i++) {
    const current = inputData[i];
    const isFirstStation = i === 0;
    // Remove the isLastStation check since we're adding a final station later

    const transformedStation = {
      station_name: current.station_name,
      arrival_time: current.arrival_time ?? "0", // Handle null arrival_time
      departure_time: current.departure_time ?? "0", // Handle null departure_time
      duration: isFirstStation ? "0" : inputData[i - 1].travel_time_to_next, // First station has "0" duration
      halt: isFirstStation ? "0" : calculateHalt(current.arrival_time, current.departure_time), // Only first station has "0" halt
      status: "blue"
    };

    result.push(transformedStation);
  }

  // Add the final destination station
  if (inputData.length > 0) {
    const lastStation = inputData[inputData.length - 1];
    if (lastStation.next_station && lastStation.travel_time_to_next) {
      const finalStation = {
        station_name: lastStation.next_station,
        arrival_time: addTimeAndDuration(lastStation.departure_time, lastStation.travel_time_to_next), // Calculate arrival time
        departure_time: "0", // Final station has no departure time
        duration: lastStation.travel_time_to_next, // Use travel_time_to_next
        halt: "0", // Halt time for final station is 0
        status: "blue"
      };
      result.push(finalStation);
    }
  }

  return result;
}


  useEffect(() => {
    
    const fetchData = async () => {
            try {
              const response = await axios.post('http://localhost:8080/service/train-route-details', {
              train_id: train_id,    // make sure these variables are defined
              train_name: train_name // make sure these variables are defined
          });


        console.log(response.data);
      const result=transformTrainSchedule(response.data);   //arrivalTime
      //console.log(result);
       setStations(result);
      } catch (error) {
        console.error('Error fetching data:', error);
      }
    };

    fetchData();
  }, [train_id, train_name]);
  
 


 const filteredStations = stations.filter(station => 
  station.station_name && station.station_name.toLowerCase().includes(searchQuery.toLowerCase())
);

  // Handle scroll events for both page and stations container
  useEffect(() => {
    const handlePageScroll = () => {
      const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
      setShowScrollToTop(scrollTop > 200);
    };

    window.addEventListener('scroll', handlePageScroll);
    return () => window.removeEventListener('scroll', handlePageScroll);
  }, []);

  // Smooth scroll to top of page
  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    });
  };

  // Smooth scroll to station (now scrolls the page to bring station into view)
  const scrollToStation = (index) => {
    const stationElement = document.getElementById(`station-${index}`);
    if (stationElement) {
      stationElement.scrollIntoView({
        behavior: 'smooth',
        block: 'center'
      });
    }
  };

  // Desktop-friendly SVG icons
  const ChevronLeft = () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="15,18 9,12 15,6"></polyline>
    </svg>
  );

  const Search = () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="11" cy="11" r="8"></circle>
      <path d="M21 21l-4.35-4.35"></path>
    </svg>
  );

  const Clock = () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="10"></circle>
      <polyline points="12,6 12,12 16,14"></polyline>
    </svg>
  );

  const Train = () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="4" y="6" width="16" height="10" rx="2"></rect>
      <circle cx="8" cy="18" r="2"></circle>
      <circle cx="16" cy="18" r="2"></circle>
      <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
    </svg>
  );

  const ArrowUp = () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="18,15 12,9 6,15"></polyline>
    </svg>
  );

  const Navigation = () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polygon points="3,11 22,2 13,21 11,13 3,11"></polygon>
    </svg>
  );

  return (
    <div 
      ref={pageContainerRef}
      style={{
        minHeight: '100vh',
        backgroundColor: '#f5f7fa',
        fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
        padding: '20px',
        position: 'relative'
      }}
    >
      <div style={{
        maxWidth: '1400px',
        margin: '0 auto',
        backgroundColor: 'white',
        borderRadius: '16px',
        boxShadow: '0 4px 20px rgba(0, 0, 0, 0.08)',
        overflow: 'auto',
        height:'720px'
      }}>
        {/* Header */}
        <div style={{
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          color: 'white',
          padding: '30px 40px'
        }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '20px'
          }}>
            <div style={{ display: 'flex', alignItems: 'center' }}>
              <Train />
              <h1 style={{
                fontSize: '28px',
                fontWeight: '700',
                margin: '0 0 0 15px',
                letterSpacing: '0.5px'
              }}>
               {train_name } ({train_id})
              </h1>
            </div>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '15px',
              fontSize: '16px',
              fontWeight: '500'
            }}>
              <Clock />
              <span>Train Schedule</span>
            </div>
          </div>  
          
          {/* Days selector */}
          <div style={{
            display: 'flex',
            gap: '10px',
            flexWrap: 'wrap'
          }}>
            {days.map((day) => (
              <button
                key={day}
                onClick={() => setSelectedDay(day)}
                style={{
                  padding: '10px 20px',
                  fontSize: '14px',
                  border: 'none',
                  borderRadius: '25px',
                  backgroundColor: selectedDay === day ? 'rgba(255, 255, 255, 0.25)' : 'rgba(255, 255, 255, 0.1)',
                  color: 'white',
                  cursor: 'pointer',
                  transition: 'all 0.3s ease',
                  fontWeight: selectedDay === day ? '600' : '400',
                  minWidth: '80px'
                }}
                onMouseEnter={(e) => {
                  if (selectedDay !== day) {
                    e.target.style.backgroundColor = 'rgba(255, 255, 255, 0.2)';
                  }
                }}
                onMouseLeave={(e) => {
                  if (selectedDay !== day) {
                    e.target.style.backgroundColor = 'rgba(255, 255, 255, 0.1)';
                  }
                }}
              >
                {day}
              </button>
            ))}
          </div>
        </div>

        {/* Search and Controls */}
        <div style={{
          padding: '25px 40px',
          backgroundColor: '#fafbfc',
          borderBottom: '1px solid #e1e8ed',
          display: 'flex',
          alignItems: 'center',
          gap: '20px'
        }}>
          <div style={{ flex: 1, position: 'relative' }}>
            <div style={{
              position: 'absolute',
              left: '15px',
              top: '50%',
              transform: 'translateY(-50%)',
              color: '#8b9dc3'
            }}>
              <Search />
            </div>
            <input
              type="text"
              placeholder="Search stations..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                width: '100%',
                paddingLeft: '50px',
                paddingRight: '20px',
                paddingTop: '15px',
                paddingBottom: '15px',
                border: '2px solid #e1e8ed',
                borderRadius: '12px',
                fontSize: '16px',
                outline: 'none',
                boxSizing: 'border-box',
                transition: 'all 0.3s ease',
                backgroundColor: 'white'
              }}
              onFocus={(e) => {
                e.target.style.borderColor = '#667eea';
                e.target.style.boxShadow = '0 0 0 3px rgba(102, 126, 234, 0.1)';
              }}
              onBlur={(e) => {
                e.target.style.borderColor = '#e1e8ed';
                e.target.style.boxShadow = 'none';
              }}
            />
          </div>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '15px',
            fontSize: '16px',
            color: '#64748b',
            fontWeight: '500'
          }}>
            <span>Journey Time: {journey_duration}</span>
            <span>•</span>
            <span>Total Distance: 450 KM</span>
          </div>
        </div>

        {/* Quick Navigation */}
        <div style={{
          padding: '15px 40px',
          backgroundColor: '#f1f5f9',
          borderBottom: '1px solid #e1e8ed',
          display: 'flex',
          alignItems: 'center',
          gap: '15px',
          overflowX: 'auto'
        }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '5px',
            color: '#64748b',
            fontSize: '14px',
            fontWeight: '500',
            minWidth: 'fit-content'
          }}>
            <Navigation />
            <span>Quick Jump:</span>
          </div>
          {filteredStations.map((station, index) => (
            <button
              key={index}
              onClick={() => scrollToStation(index)}
              style={{
                padding: '8px 16px',
                fontSize: '13px',
                border: '1px solid #e1e8ed',
                borderRadius: '20px',
                backgroundColor: 'white',
                color: '#64748b',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                minWidth: 'fit-content',
                whiteSpace: 'nowrap'
              }}
              onMouseEnter={(e) => {
                e.target.style.backgroundColor = '#667eea';
                e.target.style.color = 'white';
                e.target.style.borderColor = '#667eea';
              }}
              onMouseLeave={(e) => {
                e.target.style.backgroundColor = 'white';
                e.target.style.color = '#64748b';
                e.target.style.borderColor = '#e1e8ed';
              }}
            >
              {station.station_name}
            </button>
          ))}
        </div>

        {/* Table Header */}
        <div style={{
          padding: '20px 40px',
          backgroundColor: '#f8fafc',
          borderBottom: '2px solid #e1e8ed'
        }}>
          <div style={{
            display: 'grid',
            gridTemplateColumns: '40px 1fr 1fr 1fr 1fr 1fr 1fr',
            gap: '20px',
            alignItems: 'center',
            fontSize: '14px',
            fontWeight: '600',
            color: '#64748b',
            textTransform: 'uppercase',
            letterSpacing: '0.5px'
          }}>
            <div></div>
            <div>Station</div>
            <div style={{ textAlign: 'center' }}>Duration</div>
            <div style={{ textAlign: 'center' }}>Arrival</div>
            <div style={{ textAlign: 'center' }}>Departure</div>
            <div style={{ textAlign: 'center' }}>Stop Duration</div>
            <div style={{ textAlign: 'center' }}>Status</div>
          </div>
        </div>

        {/* Stations Table - Now allows natural page scrolling */}
        <div 
          ref={stationsContainerRef}
          style={{
            // Removed maxHeight and overflow to allow natural page scrolling
          }}
        >
          {filteredStations.map((station, index) => (
            <div 
              key={index} 
              id={`station-${index}`}
              style={{
                padding: '25px 40px',
                borderBottom: index < filteredStations.length - 1 ? '1px solid #f1f5f9' : 'none',
                transition: 'all 0.2s ease',
                cursor: 'pointer'
              }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = '#f8fafc';
              e.currentTarget.style.transform = 'translateY(-1px)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = 'transparent';
              e.currentTarget.style.transform = 'translateY(0)';
            }}
            >
              <div style={{
                display: 'grid',
                gridTemplateColumns: '40px 1fr 1fr 1fr 1fr 1fr 1fr',
                gap: '20px',
                alignItems: 'center'
              }}>
                {/* Status indicator */}
                <div style={{
                  width: '16px',
                  height: '16px',
                  borderRadius: '50%',
                  backgroundColor: station.status === 'blue' ? '#3b82f6' : '#ef4444',
                  boxShadow: `0 0 0 4px ${station.status === 'blue' ? 'rgba(59, 130, 246, 0.2)' : 'rgba(239, 68, 68, 0.2)'}`,
                  position: 'relative'
                }}>
                  <div style={{
                    position: 'absolute',
                    top: '50%',
                    left: '50%',
                    transform: 'translate(-50%, -50%)',
                    width: '3px',
                    height: '3px',
                    backgroundColor: 'white',
                    borderRadius: '50%'
                  }}></div>
                </div>
                
                {/* Station name */}
                <div>
                  <h3 style={{
                    fontSize: '20px',
                    fontWeight: '600',
                    color: '#1e293b',
                    margin: '0 0 5px 0'
                  }}>
                    {station.station_name}
                  </h3>
                  <p style={{
                    fontSize: '14px',
                    color: '#64748b',
                    margin: 0
                  }}>
                    Platform 1 • Gate A
                  </p>
                </div>

                <div>
                  <h3 style={{
                    fontSize: '20px',
                    fontWeight: '600',
                    color: '#1e293b',
                    margin: '0 0 5px 0'
                  }}>
                    {station.duration}
                  </h3>
                  <p style={{
                    fontSize: '14px',
                    color: '#64748b',
                    margin: 0
                  }}>
                  </p>
                </div>
                
                {/* Arrival */}
                <div style={{ textAlign: 'center' }}>
                  <div style={{
                    fontSize: '16px',
                    fontWeight: '600',
                    color: '#1e293b',
                    marginBottom: '3px'
                  }}>
                    {station.arrival_time}
                  </div>
                </div>
                
                {/* Departure */}
                <div style={{ textAlign: 'center' }}>
                  <div style={{
                    fontSize: '16px',
                    fontWeight: '600',
                    color: '#1e293b',
                    marginBottom: '3px'
                  }}>
                    {station.departure_time}
                  </div>
                </div>
                
                {/* Stop Duration */}
                <div style={{ textAlign: 'center' }}>
                  <span style={{
                    fontSize: '14px',
                    fontWeight: '600',
                    color: station.status === 'blue' ? '#3b82f6' : '#ef4444',
                    backgroundColor: station.status === 'blue' ? 'rgba(59, 130, 246, 0.1)' : 'rgba(239, 68, 68, 0.1)',
                    padding: '6px 12px',
                    borderRadius: '20px'
                  }}>
                    {station.halt}
                  </span>
                </div>
                
                {/* Status */}
                <div style={{ textAlign: 'center' }}>
                  <span style={{
                    fontSize: '12px',
                    fontWeight: '600',
                    color: station.status === 'blue' ? '#3b82f6' : '#ef4444',
                    backgroundColor: station.status === 'blue' ? 'rgba(59, 130, 246, 0.1)' : 'rgba(239, 68, 68, 0.1)',
                    padding: '6px 12px',
                    borderRadius: '15px',
                    textTransform: 'uppercase',
                    letterSpacing: '0.5px'
                  }}>
                    {station.status === 'blue' ? 'On Time' : 'Delayed'}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div style={{
          padding: '25px 40px',
          backgroundColor: '#f8fafc',
          borderTop: '1px solid #e1e8ed',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '20px',
            color: '#64748b',
            fontSize: '14px'
          }}>
            <span>Last Updated: 2 minutes ago</span>
            <span>•</span>
            <span>Next Update: 3:45 PM</span>
          </div>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '10px'
          }}>
            <button style={{
              padding: '10px 20px',
              backgroundColor: '#667eea',
              color: 'white',
              border: 'none',
              borderRadius: '8px',
              fontSize: '14px',
              fontWeight: '600',
              cursor: 'pointer',
              transition: 'all 0.2s ease'
            }}
            onMouseEnter={(e) => {
              e.target.style.backgroundColor = '#5a67d8';
            }}
            onMouseLeave={(e) => {
              e.target.style.backgroundColor = '#667eea';
            }}
            >
              Refresh Schedule
            </button>
          </div>
        </div>

        {/* Additional Information Section */}
        <div style={{
          padding: '40px',
          backgroundColor: '#f8fafc',
          borderTop: '1px solid #e1e8ed'
        }}>
          <h2 style={{
            fontSize: '24px',
            fontWeight: '700',
            color: '#1e293b',
            marginBottom: '30px',
            textAlign: 'center'
          }}>
            Train Information & Services
          </h2>
          
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
            gap: '30px',
            marginBottom: '40px'
          }}>
            {/* Train Features */}
            <div style={{
              backgroundColor: 'white',
              padding: '25px',
              borderRadius: '12px',
              boxShadow: '0 2px 10px rgba(0, 0, 0, 0.05)'
            }}>
              <h3 style={{
                fontSize: '18px',
                fontWeight: '600',
                color: '#1e293b',
                marginBottom: '15px'
              }}>
                Train Features
              </h3>
              <ul style={{
                listStyle: 'none',
                padding: 0,
                margin: 0,
                color: '#64748b'
              }}>
                <li style={{ padding: '8px 0', borderBottom: '1px solid #f1f5f9' }}>✓ Air Conditioned Coaches</li>
                <li style={{ padding: '8px 0', borderBottom: '1px solid #f1f5f9' }}>✓ Pantry Car Service</li>
                <li style={{ padding: '8px 0', borderBottom: '1px solid #f1f5f9' }}>✓ Reserved Seating</li>
                <li style={{ padding: '8px 0', borderBottom: '1px solid #f1f5f9' }}>✓ Luggage Compartment</li>
                <li style={{ padding: '8px 0' }}>✓ Mobile Charging Points</li>
              </ul>
            </div>

            {/* Ticket Classes */}
            <div style={{
              backgroundColor: 'white',
              padding: '25px',
              borderRadius: '12px',
              boxShadow: '0 2px 10px rgba(0, 0, 0, 0.05)'
            }}>
              <h3 style={{
                fontSize: '18px',
                fontWeight: '600',
                color: '#1e293b',
                marginBottom: '15px'
              }}>
                Available Classes
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '10px 15px',
                  backgroundColor: '#f8fafc',
                  borderRadius: '8px'
                }}>
                  <span style={{ fontWeight: '500', color: '#1e293b' }}>AC Chair</span>
                  <span style={{ color: '#667eea', fontWeight: '600' }}>৳ 750</span>
                </div>
                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '10px 15px',
                  backgroundColor: '#f8fafc',
                  borderRadius: '8px'
                }}>
                  <span style={{ fontWeight: '500', color: '#1e293b' }}>First Class</span>
                  <span style={{ color: '#667eea', fontWeight: '600' }}>৳ 550</span>
                </div>
                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '10px 15px',
                  backgroundColor: '#f8fafc',
                  borderRadius: '8px'
                }}>
                  <span style={{ fontWeight: '500', color: '#1e293b' }}>Shovan</span>
                  <span style={{ color: '#667eea', fontWeight: '600' }}>৳ 350</span>
                </div>
              </div>
            </div>

            {/* Route Information */}
            <div style={{
              backgroundColor: 'white',
              padding: '25px',
              borderRadius: '12px',
              boxShadow: '0 2px 10px rgba(0, 0, 0, 0.05)'
            }}>
              <h3 style={{
                fontSize: '18px',
                fontWeight: '600',
                color: '#1e293b',
                marginBottom: '15px'
              }}>
                Route Highlights
              </h3>
              <div style={{ color: '#64748b', lineHeight: '1.6' }}>
                <p style={{ margin: '0 0 10px 0' }}>
                  <strong>Origin:</strong> Panchagarh (Northern Bangladesh)
                </p>
                <p style={{ margin: '0 0 10px 0' }}>
                  <strong>Destination:</strong> Dhaka (Capital City)
                </p>
                <p style={{ margin: '0 0 10px 0' }}>
                  <strong>Major Stops:</strong> Dinajpur, Rajshahi, Tangail
                </p>
                <p style={{ margin: '0 0 10px 0' }}>
                  <strong>Scenic Route:</strong> Passes through rural Bangladesh
                </p>
                <p style={{ margin: '0' }}>
                  <strong>Best Views:</strong> Padma River crossing near Ishwardi
                </p>
              </div>
            </div>
          </div>

          {/* Contact Information */}
          <div style={{
            backgroundColor: 'white',
            padding: '30px',
            borderRadius: '12px',
            boxShadow: '0 2px 10px rgba(0, 0, 0, 0.05)',
            textAlign: 'center'
          }}>
            <h3 style={{
              fontSize: '20px',
              fontWeight: '600',
              color: '#1e293b',
              marginBottom: '20px'
            }}>
              Need Help?
            </h3>
            <div style={{
              display: 'flex',
              justifyContent: 'center',
              gap: '30px',
              flexWrap: 'wrap',
              color: '#64748b'
            }}>
              <div>
                <strong>Booking:</strong> 16236
              </div>
              <div>
                <strong>Enquiry:</strong> 16236
              </div>
              <div>
                <strong>Emergency:</strong> 999
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Floating Scroll to Top Button */}
      {showScrollToTop && (
        <button
          onClick={scrollToTop}
          style={{
            position: 'fixed',
            bottom: '30px',
            right: '30px',
            width: '60px',
            height: '60px',
            backgroundColor: '#667eea',
            color: 'white',
            border: 'none',
            borderRadius: '50%',
            cursor: 'pointer',
            boxShadow: '0 4px 20px rgba(102, 126, 234, 0.3)',
            transition: 'all 0.3s ease',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000
          }}
          onMouseEnter={(e) => {
            e.target.style.backgroundColor = '#5a67d8';
            e.target.style.transform = 'scale(1.1)';
          }}
          onMouseLeave={(e) => {
            e.target.style.backgroundColor = '#667eea';
            e.target.style.transform = 'scale(1)';
          }}
        >
          <ArrowUp />
        </button>
      )}
    </div>
  );
};

export default PanchagarhExpress;