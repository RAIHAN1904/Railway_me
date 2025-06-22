import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Home from './components/Home';
import RegisterPage from './components/RegisterPage'; 
import LoginPage from './components/LoginPage';
import SelectTicketPage from './components/SelectTicketsPage'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/select-tickets" element={<SelectTicketPage />} />
      </Routes>
    </BrowserRouter>
  );
}
