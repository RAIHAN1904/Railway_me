import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Home from './components/Home';
import RegisterPage from './components/RegisterPage'; 
import LoginPage from './components/LoginPage';
import SelectTicketPage from './components/SelectTicketsPage'
import TrainDetails from './components/TrainDetails.jsx';
import UserAccount from './components/UserAccount.jsx'
import UpdatePassword from './components/UpdatePassword.jsx'




export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={ <Home />} />
        <Route path="/register" element={ <RegisterPage />} />
        <Route path="/login" element={ <LoginPage />} />
        <Route path="/select-tickets" element={ <SelectTicketPage />} />
        <Route path="/train-details" element={ <TrainDetails />} />
        <Route path='/update-password' element={ <UpdatePassword/>}/>
        <Route path="/account" element={ <UserAccount /> } />
      </Routes>
    </BrowserRouter>
  );
}
