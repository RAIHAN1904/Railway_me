import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Home from './components/Home';
import RegisterPage from './components/RegisterPage';
import LoginPage from './components/LoginPage';
import SearchTicketsPage from './components/SearchTicketsPage.jsx'
import TrainInformation from './components/TrainInformationPage.jsx';
import UserAccount from './components/UserAccount.jsx'
import UpdatePassword from './components/UpdatePassword.jsx'
import MyTickets from './components/MyTicketsPage.jsx'
import SelectTicketsPage from './components/SelectTicketsPage.jsx'
import DownloadTicket from './components/DownloadTicket.jsx'
import Stats from './components/Stats.jsx'


export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/home" element={<Home />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        <Route path="/account" element={<UserAccount />} />
        <Route path='/my-tickets' element={<MyTickets />} />
        <Route path='/update-password' element={<UpdatePassword />} />


        <Route path="/search-tickets" element={<SearchTicketsPage />} />
        <Route path="/select-tickets" element={<SelectTicketsPage />} />
        <Route path="/train-information" element={<TrainInformation />} />

        <Route path='/download-ticket' element={<DownloadTicket />} />

        <Route path='/stats' element={<Stats />} />
      </Routes>
    </BrowserRouter>
  );
}
