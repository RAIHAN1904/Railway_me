import React, { useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, LineChart, Line, PieChart, Pie, Cell, ResponsiveContainer } from 'recharts';
import { TrendingUp, TrendingDown, Users, Train, DollarSign, Calendar, MapPin, Clock, Home, User } from 'lucide-react'; // Import Home and User icons
import './Stats.css';

const backend_url = process.env.REACT_APP_BACKEND_URL || 'http://localhost:8000'; // Fallback for development

const Stats = () => {
  const [timeFilter, setTimeFilter] = useState('daily');
  const [overviewStats, setOverviewStats] = useState({
    totalTickets: { value: 0, change: 0 },
    totalRevenue: { value: 0, change: 0 },
    avgPriceOfSeat: { value: 0, change: 0 } // Added avgPriceOfSeat
  });
  const [revenueData, setRevenueData] = useState([]);
  const [routePerformance, setRoutePerformance] = useState([]);
  const [occupancyTrends, setOccupancyTrends] = useState([]);
  const [classDistribution, setClassDistribution] = useState([]); // Initialized as empty array
  const [topStations, setTopStations] = useState([]);
  const [recentBookings, setRecentBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Function to handle navigation
  const navigateTo = (path) => {
    window.location.href = path; // Simple navigation for demonstration
    // If using react-router-dom, you would use:
    // const navigate = useNavigate();
    // navigate(path);
  };

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const response = await fetch(`${backend_url}/profile/stats`); // Assuming an endpoint like /profile/stats
        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }
        const data = await response.json();
        console.log("Fetched data:", data); // Log the fetched data

        // Process data for overview stats using the new 'tickets_sold' object
        const currentTicketsSold = data.tickets_sold[timeFilter].total_tickets_sold;
        const currentRevenueEarned = data.tickets_sold[timeFilter].total_revenue_earned;
        const currentAverageTicketPrice = data.tickets_sold[timeFilter].average_ticket_price;

        setOverviewStats({
          totalTickets: { value: currentTicketsSold, change: 15.2 }, // Change still hardcoded
          totalRevenue: { value: currentRevenueEarned, change: 9.8 }, // Change still hardcoded
          avgPriceOfSeat: { value: parseFloat(currentAverageTicketPrice.toFixed(2)), change: 5.0 } // Placeholder change, format to 2 decimal places
        });

        // Process data for Revenue Trend (based on timeFilter)
        const processedRevenueData = timeFilter === 'daily'
          ? data.revenue_pattern.daily.map(item => ({
              period: item.time_interval,
              revenue: parseFloat(item.total_revenue),
              tickets: data.booking_pattern.daily.find(b => b.time_interval === item.time_interval)?.total_bookings || 0
            }))
          : data.revenue_pattern.weekly.map(item => ({
              period: item.weekday,
              revenue: parseFloat(item.total_revenue),
              tickets: data.booking_pattern.weekly.find(b => b.weekday === item.weekday)?.total_bookings || 0
            }));
        setRevenueData(processedRevenueData);


        // Process data for Route Performance (based on timeFilter if applicable, otherwise default to weekly)
        const processedRoutePerformance = (timeFilter === 'daily' ? data.top_routes.daily : data.top_routes.weekly).map(route => ({
            route: route.route_name,
            passengers: route.total_seats_booked,
            revenue: parseFloat(route.total_revenue),
            // Occupancy removed as requested
        }));
        setRoutePerformance(processedRoutePerformance);


        // Process data for Occupancy Trends (daily booking pattern from backend)
        const processedOccupancyTrends = data.booking_pattern.daily.map(item => ({
            time: item.time_interval.split('–')[0], // Extract start time
            occupancy: item.total_bookings // Using total_bookings as a proxy for occupancy
        }));
        setOccupancyTrends(processedOccupancyTrends);

        // Process data for Class Distribution using 'sold_by_class'
        const classMapping = {
          ac_b: 'AC_B',
          ac_s: 'AC_S',
          f_birth: 'F_BIRTH',
          f_seat: 'F_SEAT',
          shovan: 'SHOVAN',
          s_chair: 'S_CHAIR',
          snigdha: 'SNIGDHA',
        };

        const colors = ['#8884d8', '#82ca9d', '#ffc658', '#ff7300', '#a4de6c', '#d0ed57', '#83a6ed']; // More colors for more classes

        const processedClassDistribution = Object.entries(data.sold_by_class[timeFilter]).map(([key, value], index) => ({
          name: classMapping[key] || key.toUpperCase(), // Use mapped name or uppercase key
          value: value,
          color: colors[index % colors.length] // Cycle through colors
        }));
        setClassDistribution(processedClassDistribution);


        // Process data for Top Stations (based on timeFilter)
        const processedTopStations = (timeFilter === 'daily' ? data.top_performing_stations.daily : data.top_performing_stations.weekly).map(station => ({
            station: station.station_name,
            passengers: station.total_seats_booked,
            revenue: parseFloat(station.total_revenue)
        }));
        setTopStations(processedTopStations);


        // Process data for Recent Bookings
        const processedRecentBookings = data.recent_bookings.map((booking, index) => {
          const bookingDate = new Date(booking.booking_time);
          const now = new Date();
          const diffMs = now - bookingDate; // difference in milliseconds
          const diffMins = Math.round(diffMs / (1000 * 60)); // difference in minutes
          let timeAgo;
          if (diffMins < 60) {
            timeAgo = `${diffMins} min ago`;
          } else if (diffMins < 24 * 60) {
            timeAgo = `${Math.round(diffMins / 60)} hours ago`;
          } else {
            timeAgo = `${Math.round(diffMins / (24 * 60))} days ago`;
          }

          return {
            id: `TKT${String(index + 1).padStart(3, '0')}`, // Generate a simple ID
            passenger: booking.full_name,
            route: `${booking.source_station_name}-${booking.destination_station_name}`,
            amount: parseFloat(booking.fare_paid),
            time: timeAgo
          };
        });
        setRecentBookings(processedRecentBookings);

      } catch (e) {
        setError(e);
        console.error("Error fetching data:", e);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [timeFilter]); // Re-fetch when timeFilter changes

  const StatCard = ({ title, value, change, icon: Icon, prefix = '', suffix = '' }) => (
    <div className="stat-card">
      <div className="stat-card-content">
        <div className="stat-info">
          <p className="stat-title">{title}</p>
          <p className="stat-value">
            {prefix}{typeof value === 'number' ? value.toLocaleString() : value}{suffix}
          </p>
        </div>
        <div className="stat-icon">
          <Icon className="icon" />
        </div>
      </div>
      <div className="stat-change">
        <div className={`change-indicator ${change >= 0 ? 'positive' : 'negative'}`}>
          {change >= 0 ? <TrendingUp className="trend-icon" /> : <TrendingDown className="trend-icon" />}
          <span className="change-value">{Math.abs(change)}%</span>
          <span className="change-label">from last month</span>
        </div>
      </div>
    </div>
  );

  if (loading) return <div className="loading-message">Loading dashboard data...</div>;
  if (error) return <div className="error-message">Error: {error.message}. Please try again later.</div>;

  return (
    <div className="dashboard-container">
      <div className="dashboard-content">
        {/* Header */}
        <div className="dashboard-header">
          <h1 className="dashboard-title">Bangladesh Railway Analytics Dashboard</h1>
          <p className="dashboard-subtitle">Monitor Bangladesh Railway operations performance and insights</p>
          {/* Icons for navigation */}
          <div className="nav-icons-container"> {/* Smaller class name */}
            <Home
              className="nav-icon" // Smaller class name
              onClick={() => navigateTo('/home')}
              title="Go to Home"
            />
            <User
              className="nav-icon" // Smaller class name
              onClick={() => navigateTo('/profile')}
              title="Go to Profile"
            />
          </div>
        </div>

        {/* Time Filter */}
        <div className="time-filter-container">
          <div className="time-filter-buttons">
            {['daily', 'weekly'].map((filter) => (
              <button
                key={filter}
                onClick={() => setTimeFilter(filter)}
                className={`filter-button ${timeFilter === filter ? 'active' : ''}`}
              >
                {filter.charAt(0).toUpperCase() + filter.slice(1)}
              </button>
            ))}
          </div>
        </div>

        {/* Overview Stats */}
        <div className="stats-grid">
          <StatCard
            title="Total Tickets Sold"
            value={overviewStats.totalTickets.value}
            change={overviewStats.totalTickets.change}
            icon={Users}
          />
          <StatCard
            title="Total Revenue"
            value={overviewStats.totalRevenue.value}
            change={overviewStats.totalRevenue.change}
            icon={DollarSign}
            prefix="৳"
          />
          <StatCard
            title="Avg Price of Seat"
            value={overviewStats.avgPriceOfSeat.value}
            change={overviewStats.avgPriceOfSeat.change}
            icon={DollarSign} // Using DollarSign icon for price
            prefix="৳"
          />
        </div>

        {/* Charts Row */}
        <div className="charts-grid">
          {/* Revenue Trend */}
          <div className="chart-card">
            <h3 className="chart-title">Revenue Trend</h3>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={revenueData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="period" />
                <YAxis />
                <Tooltip formatter={(value) => [`৳${value.toLocaleString()}`, 'Revenue']} />
                <Line type="monotone" dataKey="revenue" stroke="#3B82F6" strokeWidth={3} />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* Occupancy Trends */}
          <div className="chart-card">
            <h3 className="chart-title">Daily Occupancy Pattern</h3>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={occupancyTrends}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="time" />
                <YAxis />
                <Tooltip formatter={(value) => [`${value}`, 'Bookings']} /> {/* Changed to Bookings as per data */}
                <Bar dataKey="occupancy" fill="#10B981" /> {/* Using occupancy for total_bookings */}
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Route Performance & Class Distribution */}
        <div className="content-grid">
          {/* Route Performance */}
          <div className="table-card">
            <h3 className="card-title">Top Routes Performance</h3>
            <div className="table-container">
              <table className="performance-table">
                <thead>
                  <tr className="table-header">
                    <th className="table-cell header-cell">Route</th>
                    <th className="table-cell header-cell">Passengers</th>
                    <th className="table-cell header-cell">Revenue</th>
                    {/* Removed Occupancy Header */}
                  </tr>
                </thead>
                <tbody>
                  {routePerformance.map((route, index) => (
                    <tr key={index} className="table-row">
                      <td className="table-cell route-name">{route.route}</td>
                      <td className="table-cell">{route.passengers.toLocaleString()}</td>
                      <td className="table-cell">৳{route.revenue.toLocaleString()}</td>
                      {/* Removed Occupancy Data Cell */}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Class Distribution */}
          <div className="pie-chart-card">
            <h3 className="card-title">Class Distribution (Tickets Sold)</h3>
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie
                  data={classDistribution}
                  cx="50%"
                  cy="50%"
                  outerRadius={80}
                  dataKey="value"
                  label={({ name, value }) => `${name}: ${value}`} // Label shows name and value
                  labelLine={false} // Hide the line connecting label to pie slice
                >
                  {classDistribution.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip formatter={(value, name) => [`${value}`, `${name} Tickets`]} /> {/* Custom tooltip */}
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Bottom Row */}
        <div className="bottom-grid">
          {/* Top Stations */}
          <div className="stations-card">
            <h3 className="card-title">Top Performing Stations</h3>
            <div className="stations-list">
              {topStations.map((station, index) => (
                <div key={index} className="station-item">
                  <div className="station-info">
                    <MapPin className="station-icon" />
                    <div className="station-details">
                      <p className="station-name">{station.station}</p>
                      <p className="station-passengers">{station.passengers.toLocaleString()} passengers</p>
                    </div>
                  </div>
                  <div className="station-revenue">
                    <p className="revenue-amount">৳{station.revenue.toLocaleString()}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Recent Bookings */}
          <div className="bookings-card">
            <h3 className="card-title">Recent Bookings</h3>
            <div className="bookings-list">
              {recentBookings.map((booking, index) => (
                <div key={index} className="booking-item">
                  <div className="booking-info">
                    <Clock className="booking-icon" />
                    <div className="booking-details">
                      <p className="passenger-name">{booking.passenger}</p>
                      <p className="booking-route">{booking.route}</p>
                    </div>
                  </div>
                  <div className="booking-amount-time">
                    <p className="booking-amount">৳{booking.amount}</p>
                    <p className="booking-time">{booking.time}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Stats;
