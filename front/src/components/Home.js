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

        // Mock train data based on form inputs
        const mockTrainData = [
            {
                name: 'Train A',
                from: formData.fromStation,
                to: formData.toStation,
                date: formData.dateOfJourney,
                travelClass: formData.travelClass,
                price: 500,
            },
            {
                name: 'Train B',
                from: formData.fromStation,
                to: formData.toStation,
                date: formData.dateOfJourney,
                travelClass: formData.travelClass,
                price: 700,
            }
        ];

        navigate('/SelectTicket', { state: { data: mockTrainData } });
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
                            <option value="Shovon">Shovon</option>
                            <option value="Snigdha">Snigdha</option>
                            <option value="AC">AC</option>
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
