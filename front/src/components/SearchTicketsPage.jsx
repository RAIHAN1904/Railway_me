import { useLocation } from 'react-router-dom';
import { useState } from 'react';
import './SearchTicketsPage.css';
const backend_url = process.env.REACT_APP_BACKEND_URL;


const SelectTicketsPage = () => {
  const location = useLocation();
  const tickets = location.state?.tickets || [];
  const [error, setError] = useState('');
  const [expandedTrains, setExpandedTrains] = useState({});
  const [selectedTickets, setSelectedTickets] = useState([]);
  const availableTickets = tickets.filter(ticket => !ticket.is_booked);

  const ticketsByTrain = availableTickets.reduce((acc, ticket) => {
    if (!acc[ticket.train_name]) acc[ticket.train_name] = [];
    acc[ticket.train_name].push(ticket);
    return acc;
  }, {});

  const toggleTrain = (trainName) => {
    setExpandedTrains((prev) => ({
      ...prev,
      [trainName]: !prev[trainName],
    }));
  };

  const handleTicketSelect = (ticket) => {
    const isSelected = selectedTickets.find(t => t.seat_id === ticket.seat_id);
    if (isSelected) {
      setSelectedTickets(selectedTickets.filter(t => t.seat_id !== ticket.seat_id));
    } else {
      setSelectedTickets([...selectedTickets, ticket]);
    }
  };

  const handleBuy = async () => {
    if (selectedTickets.length === 0) {
      alert('Please select at least one ticket.');
      return;
    }

    console.log(localStorage.getItem('passenger_id'));
    try {
      const response = await fetch(`${backend_url}/service/buy`, {
        method: 'POST',
        headers: { 'Content-type': 'application/json' },
        body: JSON.stringify({
          passenger_id: parseInt(localStorage.getItem('passenger_id')),
          route_id: parseInt(localStorage.getItem('route_id')),
          journey_date: localStorage.getItem('journey_date'), 
          seats: selectedTickets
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
      setError("Ticket buy request sending error");
    }
  };

  return (
    <div className="tickets-page">
      <h1>Select Your Ticket</h1>
      {error && <p className="error-message">{error}</p>}

      <div className="tickets-scroll-container">
        {Object.keys(ticketsByTrain).map(trainName => (
          <div key={trainName} className="train-card">
            <div className="train-header" onClick={() => toggleTrain(trainName)}>
              <span>{trainName}</span>
              <span>{expandedTrains[trainName] ? '▲' : '▼'}</span>
            </div>
            {expandedTrains[trainName] && (
              <div className="ticket-list">
                {ticketsByTrain[trainName].map(ticket => (
                  <div key={ticket.seat_id} className="ticket-card">
                    <input
                      type="checkbox"
                      checked={selectedTickets.some(t => t.seat_id === ticket.seat_id)}
                      onChange={() => handleTicketSelect(ticket)}
                    />
                    <div className="ticket-info">
                      <p><strong>Seat:</strong> {ticket.seat_number}</p>
                      <p><strong>Coach:</strong> {ticket.coach_number}</p>
                      <p><strong>Class:</strong> {ticket.coach_type}</p>
                      <p><strong>Price:</strong> {ticket.price} BDT</p>
                      <p><strong>Window Seat:</strong> {ticket.is_window ? 'Yes' : 'No'}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="buy-button-container">
        <button
          className="buy-button"
          onClick={handleBuy}
          disabled={selectedTickets.length === 0}
        >
          Buy Selected Tickets
        </button>
      </div>
    </div>
  );
};

export default SelectTicketsPage;
