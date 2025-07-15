import React, { useEffect, useState } from 'react';
import { ArrowLeft, Clock, Users, AlertCircle, XCircle } from 'lucide-react'; // Import XCircle for close icon
import { useLocation, useNavigate } from 'react-router-dom';
import './SelectTicketsPage.css';

const backend_url = process.env.REACT_APP_BACKEND_URL;

const SelectTicket = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const { trains, journey_date, route_id, fromStation, toStation } = location.state || {};

    const coachTypeMap = {
        'f_birth': { name: 'F_BIRTH', order: 0 },
        'ac_b': { name: 'AC_B', order: 1 },
        'ac_s': { name: 'AC_S', order: 2 },
        'snigdha': { name: 'SNIGDHA', order: 3 },
        's_chair': { name: 'S_CHAIR', order: 4 },
        'f_seat': { name: 'F_SEAT', order: 5 },
        'shovan': { name: 'SHOVAN', order: 6 },
    };

    const [expandedTrainId, setExpandedTrainId] = useState(null);
    const [expandedCoachType, setExpandedCoachType] = useState(null);
    const [selectedSeats, setSelectedSeats] = useState([]);
    const [selectedCoach, setSelectedCoach] = useState('');
    const [bogi, setBogi] = useState([]);
    const [seatData, setSeatData] = useState({});
    const [processedTrains, setProcessedTrains] = useState([]);

    // NEW: State for error message
    const [errorMessage, setErrorMessage] = useState('');
    // NEW: State for error visibility
    const [showError, setShowError] = useState(false);

    // Function to display error message
    const displayError = (message) => {
        setErrorMessage(message);
        setShowError(true);
        // Automatically hide the error after 5 seconds
        setTimeout(() => {
            setShowError(false);
            setErrorMessage('');
        }, 5000);
    };

    // Effect 1: Processes initial train data to group coaches by type for display
    useEffect(() => {
        if (!trains || !Array.isArray(trains) || trains.length === 0) {
            console.warn("No train data available. Navigating back.");
            navigate('/');
            return;
        }

        const updatedTrains = trains.map(train => {
            const coachTypes = {};
            train.coaches.forEach(coach => {
                const type = coach.coach_type?.toLowerCase();
                if (type && coachTypeMap[type]) {
                    if (!coachTypes[type]) {
                        coachTypes[type] = {
                            available_seats: 0,
                            min_price: Infinity,
                            coaches: []
                        };
                    }
                    coachTypes[type].available_seats += coach.available_seats_count;

                    if (coach.seats && coach.seats.length > 0) {
                        const prices = coach.seats.filter(s => s.is_available).map(s => s.price).filter(p => typeof p === 'number');
                        const coachMinPrice = prices.length > 0 ? Math.min(...prices) : (coach.seats[0]?.price || Infinity);
                        if (coachMinPrice < coachTypes[type].min_price) {
                            coachTypes[type].min_price = coachMinPrice;
                        }
                    } else if (coachTypes[type].min_price === Infinity) {
                        coachTypes[type].min_price = 0;
                    }
                    coachTypes[type].coaches.push(coach);
                }
            });

            const sortedCoachTypes = Object.keys(coachTypes)
                .sort((a, b) => (coachTypeMap[a]?.order || Infinity) - (coachTypeMap[b]?.order || Infinity))
                .map(type => ({
                    type,
                    displayName: coachTypeMap[type]?.name || type.toUpperCase(),
                    available_seats: coachTypes[type].available_seats,
                    min_price: coachTypes[type].min_price !== Infinity ? coachTypes[type].min_price : 0,
                    coaches: coachTypes[type].coaches
                }));

            return { ...train, groupedCoaches: sortedCoachTypes };
        });
        setProcessedTrains(updatedTrains);
    }, [trains, navigate]);

    // Effect 2: Processes specific coach and seat data when a train and coach type are expanded
    useEffect(() => {
        if (!expandedTrainId || !expandedCoachType) {
            setBogi([]);
            setSeatData({});
            setSelectedCoach('');
            setSelectedSeats([]);
            return;
        }

        const currentTrain = processedTrains.find(t => t.train_id === expandedTrainId);
        if (!currentTrain) {
            console.warn("Current train not found for expansion.");
            setBogi([]);
            setSeatData({});
            setSelectedCoach('');
            setSelectedSeats([]);
            return;
        }

        const coachesForExpandedType = currentTrain.coaches.filter(
            coach => coach.coach_type?.toLowerCase() === expandedCoachType
        );

        if (!coachesForExpandedType.length) {
            console.warn(`No coaches found for type ${expandedCoachType} in train ${expandedTrainId}.`);
            setBogi([]);
            setSeatData({});
            setSelectedCoach('');
            setSelectedSeats([]);
            return;
        }

        const updatedBogi = [];
        const newSeatData = {};

        coachesForExpandedType.forEach((coachData) => {
            const coachNumber = coachData.coach_number;
            if (coachNumber) {
                updatedBogi.push({
                    id: coachNumber,
                    name: coachNumber,
                    availableSeatsCount: coachData.available_seats_count,
                    seats: coachData.seats,
                    price: coachData.seats?.[0]?.price || 0
                });

                newSeatData[coachNumber] = coachData.seats || [];
            }
        });

        setBogi(updatedBogi);
        setSeatData(newSeatData);
        console.log('Populated seatData:', newSeatData);

        if (updatedBogi.length > 0) {
            setSelectedCoach(updatedBogi[0].id);
        } else {
            setSelectedCoach('');
        }
        setSelectedSeats([]);
    }, [expandedTrainId, expandedCoachType, processedTrains]);

    const handleSeatClick = (seat) => {
        if (!seat || !seat.is_available) {
            return;
        }

        const seatId = seat.seat_id;
        let newSelectedSeats;

        if (selectedSeats.includes(seatId)) {
            newSelectedSeats = selectedSeats.filter(id => id !== seatId);
        } else {
            if (selectedSeats.length >= 4) {
                displayError('You can select a maximum of 4 seats.'); // Replaced alert
                return;
            }
            newSelectedSeats = [...selectedSeats, seatId];
        }
        setSelectedSeats(newSelectedSeats);
        console.log('Selected Seats after click:', newSelectedSeats);
    };

    const getSeatStatus = (seat) => {
        if (!seat) return 'unknown';
        if (!seat.is_available) return 'booked';
        if (selectedSeats.includes(seat.seat_id)) return 'selected';
        return 'available';
    };

    const calculateTotalPrice = () => {
        if (selectedSeats.length === 0 || !selectedCoach || !seatData[selectedCoach]) return 0;

        let total = 0;
        const allSeatsInCurrentCoach = seatData[selectedCoach];

        selectedSeats.forEach(selectedSeatId => {
            const foundSeat = allSeatsInCurrentCoach.find(seat => seat.seat_id === selectedSeatId);
            if (foundSeat && typeof foundSeat.price === 'number') {
                total += foundSeat.price;
            }
        });
        return total;
    };

    const handleBookNowClick = (trainId, coachType) => {
        if (expandedTrainId === trainId && expandedCoachType === coachType) {
            setExpandedTrainId(null);
            setExpandedCoachType(null);
            setSelectedSeats([]);
            setSelectedCoach('');
            setBogi([]);
            setSeatData({});
        } else {
            setExpandedTrainId(trainId);
            setExpandedCoachType(coachType);
            setSelectedSeats([]);
        }
    };

    const handleContinue = async () => {
      if (selectedSeats.length === 0) {
        displayError("Please select at least one seat."); // Replaced alert
        return;
      }
      if (!expandedTrainId || !expandedCoachType) {
        displayError("Please select a train and a seat class."); // Replaced alert
        return;
      }

      const currentSelectedTrain = processedTrains.find(t => t.train_id === expandedTrainId);
      if (!currentSelectedTrain) {
          displayError("Selected train details not found."); // Replaced alert
          return;
      }

      try {
        const token = localStorage.getItem('token');
        const response = await fetch(`${backend_url}/service/buy`, {
          method: 'POST',
          headers: {
              'Content-type': 'application/json',
              'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({
            route_id: route_id,
            journey_date: journey_date,
            seats: selectedSeats,
            seat_class: expandedCoachType,
            // fromStation: fromStation,
            // toStation: toStation,
            // train_name: currentSelectedTrain.train_name,
            // journey_duration: currentSelectedTrain.journey_duration,
            // departure_time: currentSelectedTrain.departure_time,
            // arrival_time: currentSelectedTrain.arrival_time,
            train_id: currentSelectedTrain.train_id
          }),
        });

        const data = await response.json();

        if (response.ok && data.url) {
          window.location.href = data.url;
        } else {
          console.error("Failed to proceed with payment. Response:", data);
          displayError(`Failed to proceed with payment: ${data.message || 'Unknown error occurred.'}`); // Replaced alert
        }
      } catch (err) {
          console.error("Error sending ticket purchase request:", err);
          displayError("An error occurred while booking tickets. Please try again later."); // Replaced alert
      }
    };

    const renderSeats = () => {
        const currentCoachSeats = seatData[selectedCoach];
        if (!currentCoachSeats || !Array.isArray(currentCoachSeats) || currentCoachSeats.length === 0) {
            return <p className="no-seats-message">No seats available for this coach.</p>;
        }

        const sortedSeats = [...currentCoachSeats].sort((a, b) => {
            const numA = parseInt(a.seat_number.match(/\d+/)?.[0] || '0');
            const numB = parseInt(b.seat_number.match(/\d+/)?.[0] || '0');
            const charA = a.seat_number.match(/[a-zA-Z]/)?.[0] || '';
            const charB = b.seat_number.match(/[a-zA-Z]/)?.[0] || '';

            if (charA !== charB) {
                return charA.localeCompare(charB);
            }
            return numA - numB;
        });

        const seatsPerRow = 4;
        const rows = [];

        for (let i = 0; i < sortedSeats.length; i += seatsPerRow) {
            const rowSeats = sortedSeats.slice(i, i + seatsPerRow);
            rows.push(rowSeats);
        }

        return (
            <div className="seat-grid">
                {rows.map((row, rowIndex) => (
                    <div
                        key={rowIndex}
                        className={`seat-row ${rowIndex === Math.floor(rows.length / 2) ? 'middle-row' : ''}`}
                    >
                        {row.map((seat, seatIndex) => {
                            const status = getSeatStatus(seat);
                            const isMarginSeat = seatIndex === 1;

                            return (
                                <button
                                    key={seat.seat_id}
                                    onClick={() => handleSeatClick(seat)}
                                    disabled={!seat.is_available}
                                    className={`seat-button ${status} ${isMarginSeat ? 'aisle-margin' : ''}`}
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

    const currentCoachDetails = bogi.find(coach => coach.id === selectedCoach);
    const selectedCoachAvailableSeatsCount = currentCoachDetails ? currentCoachDetails.availableSeatsCount : 0;
    const selectedCoachPrice = currentCoachDetails ? currentCoachDetails.price : 0;

    return (
        <div className={`select-ticket-container ${selectedSeats.length > 0 ? 'padding-bottom-active' : ''}`}>
            {/* Error Message Pop-up/Toast */}
            {showError && (
                <div className="error-popup">
                    <AlertCircle size={20} className="error-icon" />
                    <p>{errorMessage}</p>
                    <XCircle size={20} className="close-error-icon" onClick={() => setShowError(false)} />
                </div>
            )}

            {/* Header Section */}
            <div className="header">
                <div className="header-content">
                    <ArrowLeft className="back-icon" onClick={() => navigate(-1)} />
                    <h1 className="header-title">Select Tickets</h1>
                </div>
                <button className="modify-search-button" onClick={() => navigate('/')}>Modify Search</button>
            </div>

            {/* Top Info Bar (Date Navigation & Active Users) */}
            <div className="top-info-bar">
                <div className="date-nav">
                    <button className="nav-button">PREV. DAY</button>
                    <span className="current-date">{journey_date}</span>
                    <button className="nav-button">NEXT DAY</button>
                </div>
                <div className="active-users-box">
                    <span>Total Active Users on this page:</span>
                    <span className="user-count-number">1</span>
                </div>
            </div>

            {/* Warning Message */}
            <div className="warning-message">
                <div className="warning-content">
                    <AlertCircle className="warning-icon" />
                    <div className="warning-text">
                        <strong>Please Note:</strong> Other users may be in the process of purchasing tickets at this moment.
                        But in case of payment failure, those tickets may become available time-to-time.
                    </div>
                </div>
            </div>

            {/* Main Train List Container */}
            <div className="train-list-outer-container">
                {processedTrains.map((train) => (
                    <div key={train.train_id} className="train-item-card">
                        <div className="train-summary-header">
                            <span className="train-name-code">{train.train_name} ({train.train_id})</span>
                            <div className="user-activity">
                                <Users size={16} /> 0+ users are trying to book ticket(s)
                            </div>
                        </div>
                        <div className="train-route-times">
                            <div className="station-time">
                                <span className="time">{train.departure_time}</span>
                                <span className="station">{fromStation}</span>
                            </div>
                            <div className="duration-display">
                                <Clock size={14} /> {train.journey_duration}
                            </div>
                            <div className="station-time text-right">
                                <span className="time">{train.arrival_time}</span>
                                <span className="station">{toStation}</span>
                            </div>
                            <button className="train-details-button">Train Details</button>
                        </div>

                        {/* Seat Class Options (e.g., SNIGDHA, AC_B) */}
                        <div className="seat-class-options-container">
                            {train.groupedCoaches.map(classInfo => (
                                <div key={classInfo.type} className="seat-class-card">
                                    <div className="class-info-top">
                                        <span className="class-name">{classInfo.displayName}</span>
                                        <span className="price">৳{classInfo.min_price.toLocaleString()}</span>
                                        <span className="vat-text">Including VAT</span>
                                    </div>
                                    <div className="class-info-bottom">
                                        <span className="available-seats">{classInfo.available_seats} Available Tickets (Counter + Online)</span>
                                        <button
                                            className="book-now-button"
                                            onClick={() => handleBookNowClick(train.train_id, classInfo.type)}
                                        >
                                            Book Now
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* Expanded Coaches and Seats Section - Shown only when a train and coach type are selected */}
                        {(expandedTrainId === train.train_id && expandedCoachType) && (
                            <div className="expanded-section">
                                <p className="choose-seat-note">
                                    Choose your seat(s)** Maximum 4 seats can be booked at a time.
                                </p>
                                <p className="choose-seat-instruction">
                                    To know seat number(s), rest the cursor on your desired seat(s). Click on it to select or deselect.
                                </p>

                                <div className="seat-selection-area">
                                    {/* Left Panel: Coach Selector and Seat Map */}
                                    <div className="left-panel">
                                        {/* Coach Selector */}
                                        <div className="coach-selection-section">
                                            <div className="section-header">
                                                <h3 className="section-title">Select Coach</h3>
                                                {/* Display currently selected coach and its available seats */}
                                                <div className="selected-coach-display">
                                                    {selectedCoach} - {selectedCoachAvailableSeatsCount} Seat(s)
                                                </div>
                                            </div>
                                            <div className="coach-buttons-container">
                                                {bogi.map((coach) => (
                                                    <button
                                                        key={coach.id}
                                                        onClick={() => setSelectedCoach(coach.id)}
                                                        className={`coach-button ${selectedCoach === coach.id ? 'selected' : ''}`}
                                                    >
                                                        {coach.name}
                                                    </button>
                                                ))}
                                            </div>
                                        </div>

                                        {/* Legend for seat statuses */}
                                        <div className="legend-container">
                                            <div className="legend-item">
                                                <div className="legend-color available"></div>
                                                <span className="legend-text">Available</span>
                                            </div>
                                            <div className="legend-item">
                                                <div className="legend-color selected"></div>
                                                <span className="legend-text">Selected</span>
                                            </div>
                                            <div className="legend-item">
                                                <div className="legend-color in-progress"></div>
                                                <span className="legend-text">In Progress</span>
                                            </div>
                                            <div className="legend-item">
                                                <div className="legend-color booked"></div>
                                                <span className="legend-text">Booked</span>
                                            </div>
                                        </div>

                                        {/* Seat Selection Map */}
                                        <div className="seat-map-card">
                                            {renderSeats()}
                                        </div>
                                    </div>

                                    {/* Right Panel: Seat Details & Continue Purchase */}
                                    <div className="right-panel">
                                        <div className="seat-details-section">
                                            <h3 className="section-title">Seat Details</h3>
                                            <div className="details-row">
                                                <span className="detail-label">Class</span>
                                                <span className="detail-value">
                                                    {coachTypeMap[expandedCoachType]?.displayName || expandedCoachType.toUpperCase()}
                                                </span>
                                            </div>
                                            <div className="details-row">
                                                <span className="detail-label">Seats</span>
                                                <span className="detail-value">
                                                    {selectedSeats.length > 0
                                                        ? selectedSeats.map(seatId => {
                                                            const coachSeats = seatData[selectedCoach];
                                                            const seat = coachSeats?.find(s => s.seat_id === seatId);
                                                            return seat ? seat.seat_number : '';
                                                        }).filter(Boolean).join(', ')
                                                        : 'None Selected'
                                                    }
                                                </span>
                                            </div>
                                            <div className="details-row">
                                                <span className="detail-label">Fare</span>
                                                <span className="detail-value">৳{selectedCoachPrice.toLocaleString()}</span>
                                            </div>
                                            <div className="total-price-box">
                                                <span className="total-label">Total:</span>
                                                <span className="total-value">৳{calculateTotalPrice().toLocaleString()}</span>
                                            </div>
                                            <div className="child-fare-note">
                                                <AlertCircle size={14} /> Child seat fare will be adjusted in the next page
                                            </div>
                                        </div>

                                        {/* Boarding Station dropdown */}
                                        <div className="boarding-station-section">
                                            <label htmlFor="boarding-station" className="boarding-label">Boarding Station *</label>
                                            <select id="boarding-station" className="boarding-dropdown">
                                                <option>{fromStation} ({train.departure_time} {journey_date})</option>
                                            </select>
                                        </div>

                                        <button
                                            onClick={handleContinue}
                                            className="continue-purchase-button"
                                            disabled={selectedSeats.length === 0}
                                        >
                                            CONTINUE PURCHASE
                                        </button>
                                        <button className="close-button" onClick={() => handleBookNowClick(train.train_id, expandedCoachType)}>
                                            Close
                                        </button>
                                    </div>
                                </div>
                            </div>
                        )}
                        <div className="train-card-footer">
                            Info: Departs from {fromStation} on {journey_date} at {train.departure_time}.
                        </div>
                    </div>
                ))}
            </div>

            <div className={`continue-button-fixed-container ${selectedSeats.length > 0 && !(expandedTrainId && expandedCoachType) ? 'visible' : ''}`}>
                <button
                    onClick={handleContinue}
                    className="continue-button"
                >
                    Continue with {selectedSeats.length} seat{selectedSeats.length > 1 ? 's' : ''}
                    {selectedSeats.length > 0 && (
                        <span className="total-price-display">
                            • ৳{calculateTotalPrice().toLocaleString()}
                        </span>
                    )}
                </button>
            </div>
        </div>
    );
};

export default SelectTicket;