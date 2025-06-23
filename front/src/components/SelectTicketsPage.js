import { useLocation } from 'react-router-dom';
import { useState } from 'react';
import './SelectTicketsPage.css'; // Import the CSS

const SelectTicketsPage = () => {
    
  const location = useLocation();
  const tickets = location.state?.tickets || [];
  const [error, setError] = useState('');

  const ticketsByTrain = tickets.reduce((acc, ticket) => {
    if (!acc[ticket.name]) acc[ticket.name] = [];
    acc[ticket.name].push(ticket);
    return acc;
  }, {});

  const [expandedTrains, setExpandedTrains] = useState({});
  const [selectedTickets, setSelectedTickets] = useState([]);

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

    try {
        const response = await fetch('http://localhost:8080/service/buy', {
            method: 'POST',
            headers: { 'content-type': 'application/json'},
            body: JSON.stringify ({
                // passengerId: localStorage.getItem('passengerId'),
                tickets: selectedTickets
            }),
        });

        const data = await response.json();
        console.log('Data recieved: ', data);

        if(data.url) {
            window.location.href = data.url;
        } else {
            console.error("No url recieved");
        }
    } catch (err) {
        console.log("ticket buy request sending error");
        setError("ticket buy request sending error");
    }
  };

  return (
    <div className="tickets-page">
      <h1>Select Your Ticket</h1>
      {error && <p className="error-message">{error}</p>}  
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
                    <p><strong>Class:</strong> {ticket.class}</p>
                    <p><strong>Price:</strong> {ticket.seat_price} BDT</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ))}
      <button
        className="buy-button"
        onClick={handleBuy}
        disabled={selectedTickets.length === 0}
      >
        Buy Selected Tickets
      </button>
    </div>
  );
};

export default SelectTicketsPage;
