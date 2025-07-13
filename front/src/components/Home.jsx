import React, { useEffect, useState, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Link } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faArrowsRotate } from '@fortawesome/free-solid-svg-icons';
import { User } from 'lucide-react'; // Import the User icon
import './Home.css';
import bkashLogo from '../icons/bkashLogo.png';
import nagadLogo from '../icons/nagadLogo.png';
import rocketLogo from '../icons/rocketLogo.png';
import trainLogo from '../icons/trainLogo.png';
import visaLogo from '../icons/visaLogo.png';
import masterCardLogo from '../icons/masterCardLogo.png';
import axios from 'axios';

const backend_url = process.env.REACT_APP_BACKEND_URL; 

const Home = () => {
    const navigate = useNavigate();
    const [error, setError] = useState('');
    const [stations, setStations] = useState([]);
    const [showFromSuggestions, setShowFromSuggestions] = useState(false);
    const [showToSuggestions, setShowToSuggestions] = useState(false);

    const [formData, setFormData] = useState({
        fromStation: '',
        toStation: '',
        dateOfJourney: '',
        travelClass: ''
    });

    const [minDate, setMinDate] = useState("");
    const [maxDate, setMaxDate] = useState("");

    // Ref for the inactivity timer ID
    const inactivityTimerRef = useRef(null);
    // Constant for session timeout duration (15 minutes)
    const sessionTimeoutDuration = 15 * 60 * 1000;

    // Effect to set min and max dates for the journey date input
    useEffect(() => {
        const today = new Date();
        const tenDaysLater = new Date();
        tenDaysLater.setDate(today.getDate() + 10);

        const formatDate = (date) => date.toISOString().split("T")[0];

        setMinDate(formatDate(today));
        setMaxDate(formatDate(tenDaysLater));
    }, []); // Empty dependency array means this runs once on mount

    // Effect to fetch stations from the backend
    useEffect(() => {
        const fetchData = async () => {
            console.log('Attempting to fetch stations from:', `${backend_url}/service/stations`);
            try {
                const response = await axios.get(`${backend_url}/service/stations`);
                if (response.data && response.data.stations) {
                    setStations(response.data.stations);
                } else {
                    console.warn('Backend response for stations was empty or malformed.');
                    // Fallback to mock data if backend response is empty/malformed
                    setStations([
                        { name: 'Dhaka' },
                        { name: 'Chittagong' },
                        { name: 'Sylhet' },
                        { name: 'Rajshahi' },
                        { name: 'Khulna' }
                    ]);
                    setError('Failed to load live station data. Using mock data.');
                }
            } catch (err) {
                console.error('Error fetching stations:', err);
                setError('Failed to load station data. Please check your backend server and network connection.');
                // Provide mock data if API call fails
                setStations([
                    { name: 'Dhaka' },
                    { name: 'Chittagong' },
                    { name: 'Sylhet' },
                    { name: 'Rajshahi' },
                    { name: 'Khulna' }
                ]);
            }
        }
        fetchData();
    }, []); // Empty dependency array means this runs once on mount

    // Memoized callback function to reset the inactivity timer
    const resetInactivityTimer = useCallback(() => {
        // Clear any existing timer
        if (inactivityTimerRef.current) {
            clearTimeout(inactivityTimerRef.current);
        }

        // Set a new timer
        inactivityTimerRef.current = setTimeout(() => {
            // Clear session data from localStorage
            localStorage.removeItem('isLoggedIn');
            localStorage.removeItem('loginTimestamp');
            localStorage.removeItem('passengerId');
            // Navigate to the login page
            navigate('/login');
        }, sessionTimeoutDuration);
    }, [navigate, sessionTimeoutDuration]); // Dependencies for useCallback

    // Effect to manage user session timeout based on inactivity
    useEffect(() => {
        // Check if session has already timed out on component mount
        const loginTimestamp = localStorage.getItem('loginTimestamp');
        if (loginTimestamp && Date.now() - parseInt(loginTimestamp) > sessionTimeoutDuration) {
            localStorage.removeItem('isLoggedIn');
            localStorage.removeItem('loginTimestamp');
            localStorage.removeItem('passengerId');
            navigate('/login');
            return; // Exit early if session already timed out
        }

        // Add event listeners for user activity to reset the timer
        window.addEventListener('mousemove', resetInactivityTimer);
        window.addEventListener('keypress', resetInactivityTimer);
        window.addEventListener('click', resetInactivityTimer); // Added click for broader activity detection
        window.addEventListener('scroll', resetInactivityTimer); // Added scroll for broader activity detection

        // Initialize the timer
        resetInactivityTimer();

        // Cleanup function: runs when component unmounts or dependencies change
        return () => {
            window.removeEventListener('mousemove', resetInactivityTimer);
            window.removeEventListener('keypress', resetInactivityTimer);
            window.removeEventListener('click', resetInactivityTimer);
            window.removeEventListener('scroll', resetInactivityTimer);
            // Clear the timer when the component unmounts
            if (inactivityTimerRef.current) {
                clearTimeout(inactivityTimerRef.current);
            }
        };
    }, [resetInactivityTimer, sessionTimeoutDuration, navigate]); // Dependencies for useEffect

    // Handle form input changes
    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prevState => ({
            ...prevState,
            [name]: value
        }));

        // Show suggestions based on input length
        if (name === 'fromStation') {
            setShowFromSuggestions(value.length > 0);
        } else if (name === 'toStation') {
            setShowToSuggestions(value.length > 0);
        }
    };

    // Filter stations based on input for autocomplete
    const getFilteredStations = (input) => {
        if (!input) return [];

        return stations
            .filter(station =>
                station &&
                station.name &&
                station.name.toLowerCase().includes(input.toLowerCase())
            )
            .sort((a, b) => {
                const aStartsWith = a.name.toLowerCase().startsWith(input.toLowerCase());
                const bStartsWith = b.name.toLowerCase().startsWith(input.toLowerCase());

                if (aStartsWith && !bStartsWith) return -1;
                if (!aStartsWith && bStartsWith) return 1;

                return a.name.localeCompare(b.name);
            })
            .slice(0, 5); // Limit to 5 suggestions
    };

    // Handle selection of a station from suggestions
    const handleStationSelect = (stationName, fieldName) => {
        setFormData(prevState => ({
            ...prevState,
            [fieldName]: stationName
        }));

        // Hide suggestions after selection
        if (fieldName === 'fromStation') {
            setShowFromSuggestions(false);
        } else if (fieldName === 'toStation') {
            setShowToSuggestions(false);
        }
    };

    // Handle swapping of 'From' and 'To' stations
    const handleSwapStations = () => {
        setFormData(prevState => ({
            ...prevState,
            fromStation: prevState.toStation,
            toStation: prevState.fromStation
        }));
        setShowFromSuggestions(false);
        setShowToSuggestions(false);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        // Basic form validation
        if (!formData.fromStation || !formData.toStation || !formData.dateOfJourney || !formData.travelClass) {
            setError('Please fill out all fields');
            return;
        }

        if (formData.fromStation === formData.toStation) {
            setError('From station and To station cannot be the same!');
            return;
        }

        const isLoggedIn = localStorage.getItem('isLoggedIn');
        const token = localStorage.getItem('token'); 

        if (isLoggedIn !== 'true' || !token) {
            setError('You must first login');
            navigate('/login'); 
            return;
        }

        try {
            console.log('Attempting to search tickets with:', {
                source_station: formData.fromStation,
                destination_station: formData.toStation,
                journey_date: formData.dateOfJourney
            });

            const response = await axios.post(
                `${backend_url}/service/search`,
                {
                    source_station: formData.fromStation,
                    destination_station: formData.toStation,
                    journey_date: formData.dateOfJourney
                },
                {
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${token}` // Include the JWT in the Authorization header
                    }
                }
            );

            console.log('Server response:', response.data);

            // Navigate to the select-ticket page with the server's response
            navigate('/select-ticket', {
                state: {
                    searchResult: response.data, // Pass the entire response data
                    fromStation: formData.fromStation,
                    toStation: formData.toStation,
                    journey_date: formData.dateOfJourney,
                    travelClass: formData.travelClass // Also pass the travelClass if needed
                }
            });

        } catch (err) {
            console.error('Error searching for tickets:', err);
            if (err.response) {
                // The request was made and the server responded with a status code
                // that falls out of the range of 2xx
                if (err.response.status === 404) {
                    setError(err.response.data.message || 'Route not found for the selected stations.');
                } else if (err.response.status === 401 || err.response.status === 403) {
                    // Handle unauthorized or forbidden errors, e.g., token expired
                    setError('Session expired or unauthorized. Please log in again.');
                    localStorage.removeItem('isLoggedIn');
                    localStorage.removeItem('loginTimestamp');
                    localStorage.removeItem('passengerId');
                    localStorage.removeItem('token'); // Clear the expired token
                    navigate('/login');
                } else {
                    setError(err.response.data.message || 'An error occurred while searching for tickets.');
                }
            } else if (err.request) {
                // The request was made but no response was received
                setError('No response from server. Please check your network connection.');
            } else {
                // Something happened in setting up the request that triggered an Error
                setError('Error setting up the request.');
            }
        }
    };
    
    // Determine login status
    const isLoggedIn = localStorage.getItem('isLoggedIn') === 'true';

    // Handle account icon click
    const handleAccountClick = () => {
        navigate('/account'); // Navigate to the account page
    };

    return (
        <div className="site-home">
            <header className="navbar">
                <nav className="nav-container">
                    <a href="/" className="brand">Bangladesh Railway</a>
                    <ul className="nav-links">
                        <li><Link to="/">Home</Link></li>
                        <li><Link to="/train-information">Train Information</Link></li>
                        <li><Link to="/my-tickets">My Tickets</Link></li>
                        <li><Link to="/contact-us">Contact Us</Link></li>
                        {/* Conditional rendering for Login/Account Icon */}
                        {isLoggedIn ? (
                            <li className="account-icon-container">
                                <button className="account-icon-button" onClick={handleAccountClick}>
                                    <User size={20} color="#fff" /> {/* Lucide React User icon */}
                                </button>
                            </li>
                        ) : (
                            <>
                                <li><Link to="/login">Login</Link></li>
                                <li><Link to="/register">Register</Link></li>
                            </>
                        )}
                    </ul>
                </nav>
            </header>

            <main className="main-content">
                <section className="search-section">
                    <h2>Search Trains</h2>

                    {error && <p className="error-message">{error}</p>}

                    <form className="search-form" onSubmit={handleSubmit}>
                        <div className="autocomplete-container">
                            <input
                                type="text"
                                name="fromStation"
                                placeholder="From Station"
                                value={formData.fromStation}
                                onChange={handleChange}
                                onFocus={() => setShowFromSuggestions(formData.fromStation.length > 0)}
                                onBlur={() => setTimeout(() => setShowFromSuggestions(false), 200)}
                                autoComplete="off"
                                required
                            />
                            {showFromSuggestions && (
                                <ul className="suggestions">
                                    {getFilteredStations(formData.fromStation).map((station, index) => (
                                        <li
                                            key={index}
                                            onMouseDown={() => handleStationSelect(station.name, 'fromStation')}
                                        >
                                            {station.name}
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </div>

                        <div className="swap-container">
                            <button
                                type="button"
                                className="swap-button"
                                onMouseDown={handleSwapStations}
                                title="Swap stations"
                            >
                                <FontAwesomeIcon icon={faArrowsRotate} size="lg" />
                            </button>
                        </div>

                        <div className="autocomplete-container">
                            <input
                                type="text"
                                name="toStation"
                                placeholder="To Station"
                                value={formData.toStation}
                                onChange={handleChange}
                                onFocus={() => setShowToSuggestions(formData.toStation.length > 0)}
                                onBlur={() => setTimeout(() => setShowToSuggestions(false), 200)}
                                autoComplete="off"
                                required
                            />
                            {showToSuggestions && (
                                <ul className="suggestions">
                                    {getFilteredStations(formData.toStation).map((station, index) => (
                                        <li
                                            key={index}
                                            onMouseDown={() => handleStationSelect(station.name, 'toStation')}
                                        >
                                            {station.name}
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </div>

                        <input
                            type="date"
                            name="dateOfJourney"
                            value={formData.dateOfJourney}
                            onChange={handleChange}
                            required
                            min={minDate}
                            max={maxDate}
                        />
                        <select
                            name="travelClass"
                            value={formData.travelClass}
                            onChange={handleChange}
                            required
                        >
                            <option value="">Choose a Class</option>
                            <option value="Shovon_Chair">Shovon_Chair</option>
                            <option value="Snigdha">Snigdha</option>
                            <option value="AC_B">AC_B</option>
                        </select>
                        <button type="submit">Search Trains</button>
                    </form>
                </section>

                <section className="info-section">
                    <img src={trainLogo} alt="Train" />
                    <p>
                        Easy <span className="highlight">purchase of tickets</span> using online payment methods.
                    </p>
                    <div className="payment-logos">
                        <img src={bkashLogo} alt="Bkash" />
                        <img src={masterCardLogo} alt="MasterCard" />
                        <img src={nagadLogo} alt="Nagad" />
                        <img src={rocketLogo} alt="Rocket" />
                        <img src={visaLogo} alt="Visa" />
                        <img src={masterCardLogo} alt="MasterCard" />
                    </div>
                </section>
            </main>

            <footer className="footer">
                <p>&copy; 2025 Bangladesh Railway. All rights reserved.</p>
                <div className="footer-links">
                    <a href="/">Privacy Policy</a>
                    <a href="/">Terms of Service</a>
                </div>
            </footer>
        </div>
    );
};

export default Home;