import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Link } from 'react-router-dom';
import './Home.css';
import bkashLogo from '../icons/bkashLogo.png';
import nagadLogo from '../icons/nagadLogo.png';
import rocketLogo from '../icons/rocketLogo.png';
import trainLogo from '../icons/trainLogo.png';
import visaLogo from '../icons/visaLogo.png';
import masterCardLogo from '../icons/masterCardLogo.png';

const Home = () => {
    const navigate = useNavigate(); 
    const [error, setError] = useState('');

    const [formData, setFormData] = useState({
        fromStation: '',
        toStation: '',
        dateOfJourney: '',
        travelClass: ''
    });

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prevState => ({
            ...prevState,
            [name]: value
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        if(!formData.fromStation || !formData.toStation || !formData.dateOfJourney || !formData.travelClass) {
            setError('Please fill out all fields');
            return;
        }

        try {
            const response = await fetch('http://localhost:8080/service/search', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json'},
                body: JSON.stringify ({
                    source_station: formData.fromStation,
                    destination_station: formData.toStation,
                    journey_date: formData.dateOfJourney,
                    ticket_class: formData.travelClass
                }),
            });

            const data = await response.json();
            localStorage.setItem('route_id', data.route_id);
            localStorage.setItem('journey_date', data.journey_date);
            // localStorage.setItem('passenger_id', data.passenger_id);

            console.log(localStorage.getItem('route_id'), localStorage.getItem('journey_date'));

            setError(data.message);
            setTimeout(() => {
                navigate('/select-tickets', { state: { tickets: data.seats } });
            }, 1000);
        } catch (err) {
            setError(err);
        }
    };

    return (
        <div className="site-home">
            {/* Navigation Bar */}
            <header className="navbar">
                <nav className="nav-container">
                    <a href="/" className="brand">Bangladesh Railway</a>
                    <ul className="nav-links">
                        <li><Link to="/">Home</Link></li> 
                        <li><Link to="/login">Login</Link></li> 
                        <li><Link to="/register">Register</Link></li> 
                        <li><Link to="/">Train Information</Link></li> 
                        <li><Link to="/">Contact Us</Link></li> 
                    </ul>
                </nav>
            </header>

            {/* Hero Section */}
            <main className="main-content">
                <section className="search-section">
                    <h2>Search Trains</h2>

                    {error && <p className="error-message">{error}</p>}

                    <form className="search-form" onSubmit={handleSubmit}>
                        <input
                            type="text"
                            name="fromStation"
                            placeholder="From Station"
                            value={formData.fromStation}
                            onChange={handleChange}
                            required
                        />
                        <input
                            type="text"
                            name="toStation"
                            placeholder="To Station"
                            value={formData.toStation}
                            onChange={handleChange}
                            required
                        />
                        <input
                            type="date"
                            name="dateOfJourney"
                            value={formData.dateOfJourney}
                            onChange={handleChange}
                            required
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

                {/* Train Image & Info Section */}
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
                    </div>
                </section>
            </main>

            {/* Footer */}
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
