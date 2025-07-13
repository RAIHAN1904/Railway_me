import React, { useEffect, useState } from 'react';
import { ArrowLeft, Clock, Users, AlertCircle } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';

const SelectTicket = () => {
  const navigate=useNavigate();
   const location = useLocation();
   const { departure_time, journey_duration, arrival_time, coaches, 
    train_name, train_id,seatClass,fromStation,toStation,dummyCoach,
    journey_date, route_id } = location.state;
  // Mock data based on your structure

   const allCoachType=['f_birth','ac_b','ac_s','snigdha','s_chair','f_seat','s_chair','shovan'];
  //console.log(dummyCoach);
  //console.log(allCoach);
  console.log(coaches);

  const mockData = {
    departure_time: departure_time,
    journey_duration: journey_duration,
    arrival_time: arrival_time,
    train_name: train_name,
    train_id: train_id,
    seatClass: seatClass,
    fromStation: fromStation,
    toStation: toStation
  };


  const [selectedSeats, setSelectedSeats] = useState([]);
  const [selectedCoach, setSelectedCoach] = useState('');
  const [bogi, setBogi] = useState([]);
  const [seatData, setSeatData] = useState({});

  useEffect(() => {


      const sortCoachesByType = (coach) => {
      const orderMap = new Map();
      allCoachType.forEach((type, index) => {
        if (!orderMap.has(type)) orderMap.set(type, index); // only set first occurrence
      });

      return coach.slice().sort((a, b) => {
        const indexA = orderMap.has(a) ? orderMap.get(a) : Infinity;
        const indexB = orderMap.has(b) ? orderMap.get(b) : Infinity;
        return indexA - indexB;
      });
    };

    const allCoach=sortCoachesByType(dummyCoach);
    console.log(allCoach);
    let startIndex = allCoach.indexOf(seatClass.toLowerCase());
    let count=coaches.length;
    const updatedBogi = [];
    const newSeatData = {};
   

    // Create coaches based on your design
   // const coachNames = ['DA', 'UMA', 'CHA', 'SCHA', 'JA', 'JHA', 'NEO', 'TA', 'THA', 'DHA'];
   const PossiblecoachNames= ['KA','KHA','GA','GHA','UMA','CHA','SChA','JA','JHA','NEO','TA','THA','DHA'];

    const getCoachSubset = (startIndex, count) => {
    return PossiblecoachNames.slice(startIndex, startIndex + count);
    };

    const coachNames=getCoachSubset(startIndex,count);
    setSelectedCoach(coachNames[0]);
    console.log(coaches);

    
    coachNames.forEach((coachName, index) => {
      const coachData = coaches[index];

      updatedBogi.push({
        id: coachName,
        name: coachName,
        status: coachData.available_seats_count === 0 ? 'booked' : 'available',
        seats: coachData.seats
      });

      if (!newSeatData[coachName]) {
        newSeatData[coachName] = { available: [], booked: [] };
      }

      coachData.seats.forEach(seat => {
        if (seat.is_available) {
          newSeatData[coachName].available.push(seat);
        } else {
          newSeatData[coachName].booked.push(seat);
        }
      });
    });

    setSeatData(newSeatData);
    setBogi(updatedBogi);
  }, []);

  const handleSeatClick = (seat) => {
    if (!seat.is_available) return;

    const seatId = seat.seat_id;
    if (selectedSeats.includes(seatId)) {
      setSelectedSeats(selectedSeats.filter(id => id !== seatId));
    } else {
      // Check if adding this seat would exceed the limit of 4
      if (selectedSeats.length >= 4) {
        alert('You can select a maximum of 4 seats');
        return;
      }
      setSelectedSeats([...selectedSeats, seatId]);
    }
  };

  const getSeatStatus = (seat) => {
    if (!seat.is_available) return 'booked';
    if (selectedSeats.includes(seat.seat_id)) return 'selected';
    return 'available';
  };

  const handleContinue =async () => {
    // Handle continue action here
   // navigate('')
     const passengerId=localStorage.getItem('passengerId');
     console.log(localStorage.getItem('passenger_id'));
  //  if(!passengerId) navigate('/');
   

    
    try {
      const response = await fetch('http://localhost:8080/service/buy', {
        method: 'POST',
        headers: { 'Content-type': 'application/json' },
        body: JSON.stringify({
          passengerId:passengerId,
          route_id: route_id,
          journey_date: journey_date, 
          seats: selectedSeats,
          seat_class: seatClass,
          fromStation:fromStation,
          toStation:toStation,
          train_name:train_name,
          train_id:train_id,
          journey_duration:journey_duration,
          departure_time:departure_time
        }),
      });

      const data = await response.json();

      if (data.url) {
        window.location.href = data.url;
      } else {
        console.error("No URL received");
      }
    } catch (err) {
      console.error("Ticket buy request sending error");
      //setError("Ticket buy request sending error");
    }
  
    console.log('Proceeding with selected seats:', selectedSeats);
    console.log('৳'+(selectedSeats.length * 1271).toLocaleString());
    alert(`Continuing with ${selectedSeats.length} selected seat${selectedSeats.length > 1 ? 's' : ''}`);
  };



  const renderSeats = () => {
    const currentCoachData = seatData[selectedCoach];
    if (!currentCoachData) return null;

    const allSeats = [...currentCoachData.available, ...currentCoachData.booked];
    const seatsPerRow = 4;
    const rows = [];

    for (let i = 0; i < allSeats.length; i += seatsPerRow) {
      const rowSeats = allSeats.slice(i, i + seatsPerRow);
      rows.push(rowSeats);
    }
//paddingBottom
    return (
      <div style={{ 
        display: 'grid', 
        gridTemplateColumns: '1fr', 
        gap: '8px', 
        maxHeight: '400px', 
        overflowY: 'auto' 
      }}>
        {rows.map((row, rowIndex) => (
          <div key={rowIndex} style={{ 
            display: 'flex', 
            justifyContent: 'center', 
            gap: '8px',
            marginBottom: rowIndex === Math.floor(rows.length / 2) ? '100px' : '0'
          }}>
            {row.map((seat, seatIndex) => {
              const status = getSeatStatus(seat);
              
              let seatStyle = {
                width: '60px',
                height: '60px',
                borderRadius: '24px',
                border: '5px solid',
                fontSize: '12px',
                fontWeight: '500',
                transition: 'all 0.2s',
                cursor: seat.is_available ? 'pointer' : 'not-allowed',
                marginRight: seatIndex === 1 ? '650px' : '0',
                opacity: seat.is_available && selectedSeats.length >= 4 && !selectedSeats.includes(seat.seat_id) ? '0.5' : '1'
              };

              if (status === 'available') {
                seatStyle = {
                  ...seatStyle,
                  backgroundColor: '#ffffff',
                  borderColor: '#d1d5db',
                  color: '#374151'
                };
              } else if (status === 'selected') {
                seatStyle = {
                  ...seatStyle,
                  backgroundColor: '#3b82f6',
                  borderColor: '#3b82f6',
                  color: '#ffffff'
                };
              } else {
                seatStyle = {
                  ...seatStyle,
                  backgroundColor: '#f97316',
                  borderColor: '#f97316',
                  color: '#ffffff'
                };
              }

              return (
                <button
                  key={seat.seat_id}
                  onClick={() => handleSeatClick(seat)}
                  disabled={!seat.is_available}
                  style={seatStyle}
                  onMouseEnter={(e) => {
                    if (seat.is_available && status === 'available' && selectedSeats.length < 4) {
                      e.target.style.borderColor = '#60a5fa';
                      e.target.style.backgroundColor = '#eff6ff';
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (seat.is_available && status === 'available' && selectedSeats.length < 4) {
                      e.target.style.borderColor = '#d1d5db';
                      e.target.style.backgroundColor = '#ffffff';
                    }
                  }}
                >
                  {seat.seat_number}
                </button>
              );
            })}
          </div>
        ))}
      </div>
    );
  };




  

  return (
    <div style={{ 
      minHeight: '120vh', 
      backgroundColor: '#f9fafb',
      paddingBottom: selectedSeats.length > 0 ? '140px' : '0'
    }}>
      {/* Header */}
      <div style={{ 
        backgroundColor: '#ffffff', 
        boxShadow: '0 1px 3px rgba(0,0,0,0.1)', 
        borderBottom: '1px solid #e5e7eb', 
        padding: '12px 16px' 
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <ArrowLeft style={{ width: '20px', height: '20px', color: '#6b7280' }} />
            <h1 style={{ fontSize: '18px', fontWeight: '600', color: '#111827', margin: 0 }}>
              {mockData.train_name} ({mockData.train_id})
            </h1>
          </div>
          <button style={{ 
            color: '#2563eb', 
            fontWeight: '500', 
            background: 'none', 
            border: 'none', 
            cursor: 'pointer' 
          }}>
            Cancel
          </button>
        </div>
      </div>

      {/* Train Info */}
      <div style={{ 
        backgroundColor: '#ffffff', 
        margin: '16px', 
        borderRadius: '8px', 
        boxShadow: '0 1px 3px rgba(0,0,0,0.1)', 
        padding: '16px' 
      }}>
        <div style={{ 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'space-between', 
          marginBottom: '12px' 
        }}>
          <div style={{ color: '#ea580c', fontWeight: '500' }}>
            {mockData.train_name} ({mockData.train_id})
          </div>
          <div style={{ 
            display: 'flex', 
            alignItems: 'center', 
            gap: '4px', 
            fontSize: '14px', 
            color: '#6b7280' 
          }}>
            <Users style={{ width: '16px', height: '16px' }} />
            <span>0+ users are trying to book ticket(s)</span>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <div style={{ fontSize: '14px', color: '#6b7280' }}>Departure</div>
            <div style={{ fontWeight: '500' }}>{mockData.fromStation}</div>
            <div style={{ fontSize: '14px', color: '#4b5563' }}>{journey_date} {mockData.departure_time}</div>
          </div>
          
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <div style={{ width: '32px', height: '2px', backgroundColor: '#d1d5db' }}></div>
            <div style={{ textAlign: 'center' }}>
              <Clock style={{ width: '16px', height: '16px', color: '#6b7280', margin: '0 auto 4px' }} />
              <div style={{ fontSize: '14px', color: '#6b7280' }}>{mockData.journey_duration}</div>
            </div>
            <div style={{ width: '32px', height: '2px', backgroundColor: '#d1d5db' }}></div>
          </div>

          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: '14px', color: '#6b7280' }}>Arrival</div>
            <div style={{ fontWeight: '500' }}>{mockData.toStation}</div>
            <div style={{ fontSize: '14px', color: '#4b5563' }}>13 JUL, {mockData.arrival_time}</div>
          </div>
        </div>

        <div style={{ 
          marginTop: '12px', 
          display: 'flex', 
          gap: '16px', 
          fontSize: '14px' 
        }}>
          <div>Coach: <span style={{ fontWeight: '500' }}>{selectedCoach}</span></div>
          <div>Class: <span style={{ fontWeight: '500' }}>{mockData.seatClass}</span></div>
        </div>
      </div>

      {/* Warning Message */}
      <div style={{ 
        margin: '16px', 
        backgroundColor: '#fef3c7', 
        border: '1px solid #f59e0b', 
        borderRadius: '8px', 
        padding: '12px' 
      }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
          <AlertCircle style={{ 
            width: '20px', 
            height: '20px', 
            color: '#d97706', 
            marginTop: '2px', 
            flexShrink: 0 
          }} />
          <div style={{ fontSize: '14px', color: '#92400e' }}>
            <strong>Please Note:</strong> Other users may be in the process of purchasing tickets at this moment. 
            But in case of payment failure, those tickets may become available time-to-time.
          </div>
        </div>
      </div>

      {/* Legend */}
      <div style={{ 
        margin: '16px', 
        display: 'flex', 
        alignItems: 'center', 
        gap: '16px', 
        fontSize: '14px' 
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div style={{ 
            width: '12px', 
            height: '12px', 
            borderRadius: '50%', 
            backgroundColor: '#ffffff', 
            border: '1px solid #d1d5db' 
          }}></div>
          <span style={{ color: '#4b5563' }}>Available</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div style={{ 
            width: '12px', 
            height: '12px', 
            borderRadius: '50%', 
            backgroundColor: '#3b82f6' 
          }}></div>
          <span style={{ color: '#4b5563' }}>Selected</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div style={{ 
            width: '12px', 
            height: '12px', 
            borderRadius: '50%', 
            backgroundColor: '#10b981' 
          }}></div>
          <span style={{ color: '#4b5563' }}>In Progress</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div style={{ 
            width: '12px', 
            height: '12px', 
            borderRadius: '50%', 
            backgroundColor: '#f97316' 
          }}></div>
          <span style={{ color: '#4b5563' }}>Booked</span>
        </div>
      </div>

      {/* Coach Selection */}
      <div style={{ margin: '16px', marginTop: '24px' }}>
        <div style={{ 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'space-between', 
          marginBottom: '12px' 
        }}>
          <h2 style={{ fontSize: '18px', fontWeight: '500', margin: 0 }}>Select Coach</h2>
          <div style={{ fontSize: '14px', color: '#ea580c', fontWeight: '500' }}>
            {selectedCoach} Selected
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
          {bogi.map((coach) => (
            <button
              key={coach.id}
              onClick={() => setSelectedCoach(coach.id)}
              style={{
                padding: '8px 16px',
                borderRadius: '24px',
                fontSize: '14px',
                fontWeight: '500',
                transition: 'all 0.2s',
                border: selectedCoach === coach.id ? 'none' : '1px solid #fed7aa',
                backgroundColor: selectedCoach === coach.id ? '#2563eb' : '#fed7aa',
                color: selectedCoach === coach.id ? '#ffffff' : '#c2410c',
                cursor: 'pointer'
              }}
              onMouseEnter={(e) => {
                if (selectedCoach !== coach.id && coach.status !== 'booked') {
                  e.target.style.backgroundColor = '#fdba74';
                }
              }}
              onMouseLeave={(e) => {
                if (selectedCoach !== coach.id) {
                  e.target.style.backgroundColor = '#fed7aa';
                }
              }}
            >
              {coach.name}
            </button>
          ))}
        </div>
      </div>

      {/* Seat Selection */}
      <div style={{ margin: '16px', marginTop: '24px', marginBottom: '2px' }}>
        <div style={{ 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'space-between', 
          marginBottom: '12px' 
        }}>
          <h2 style={{ fontSize: '18px', fontWeight: '500', margin: 0 }}>Select Seats</h2>
          <div style={{ fontSize: '14px', color: '#ea580c', fontWeight: '500' }}>
            {selectedSeats.length}/4 Selected
          </div>
        </div>

        <div style={{ 
          backgroundColor: '#ffffff', 
          borderRadius: '8px', 
          boxShadow: '0 1px 3px rgba(0,0,0,0.1)', 
          padding: '16px' 
        }}>
          {renderSeats()}
        </div>
      </div>

      {/* Continue Button - Fixed at bottom */}
      <div style={{ 
        position: 'fixed', 
        bottom: 0, 
        left: 0, 
        right: 0, 
        backgroundColor: '#ffffff', 
        borderTop: '1px solid #e5e7eb', 
        padding: '16px',
        boxShadow: '0 -4px 6px -1px rgba(0, 0, 0, 0.1)',
        transform: selectedSeats.length > 0 ? 'translateY(0)' : 'translateY(100%)',
        transition: 'transform 0.3s ease-in-out',
        zIndex: 1000
      }}>
        <button 
          onClick={handleContinue}
          style={{
            width: '100%',
           backgroundColor: '#2E8B57',
            color: '#ffffff',
            padding: '14px 16px',
            borderRadius: '8px',
            fontWeight: '600',
            border: 'none',
            cursor: 'pointer',
            fontSize: '16px',
            boxShadow: '0 4px 14px 0 rgba(37, 99, 235, 0.39)',
            transition: 'all 0.2s ease-in-out',
            transform: 'scale(1)'
          }}
          onMouseEnter={(e) => {
            e.target.style.backgroundColor = '#2E8B57';
            e.target.style.transform = 'scale(1.02)';
            e.target.style.boxShadow = '0 6px 20px 0 rgba(37, 99, 235, 0.5)';
          }}
          onMouseLeave={(e) => {
            e.target.style.backgroundColor = '#2E8B57';
            e.target.style.transform = 'scale(1)';
            e.target.style.boxShadow = '0 4px 14px 0 rgba(37, 99, 235, 0.39)';
          }}
        >
          Continue with {selectedSeats.length} seat{selectedSeats.length > 1 ? 's' : ''} 
          {selectedSeats.length > 0 && (
            <span style={{ 
              marginLeft: '8px', 
              opacity: '0.8',
              fontSize: '14px' 
            }}>
              • ৳{(selectedSeats.length * 1271).toLocaleString()}
            </span>
          )}
        </button>
      </div>
    </div>
  );
};

export default SelectTicket;