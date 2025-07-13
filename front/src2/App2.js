import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Home from './components/Home';
import RegisterPage from './components/RegisterPage'; 
import LoginPage from './components/LoginPage';
import TicketBooking from './components/TicketBooking.jsx';
import SelectTicket from './components/SelectTicket.jsx'
import TrainDetails from './components/TrainDetails.jsx';
import DownloadTicket from './components/DownloadTicket.jsx'
import UserAccount from './components/UserAccount.jsx'
import UpdatePassword from './components/UpdatePassword.jsx'
import JourneyDetails from './components/JourneyDetails.jsx'
import { library } from '@fortawesome/fontawesome-svg-core';
import { fas } from '@fortawesome/free-solid-svg-icons';

library.add(fas);
export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
         <Route path="/account" element={<UserAccount />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/select-tickets" element={<TicketBooking/>} />
        <Route path="/train-details" element={<TrainDetails />} />
        <Route path='/buy-ticket' element={<SelectTicket />} />
        <Route path='/payment-confirmation' element={<DownloadTicket />} />
        <Route path='/update-password' element={<UpdatePassword/>}/>
        <Route path='/my-tickets'element={<JourneyDetails/>}/>
      </Routes>
    </BrowserRouter>
  );
}
