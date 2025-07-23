import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import TrainDetails from './components/TrainDetails.jsx';
import { library } from '@fortawesome/fontawesome-svg-core';
import { fas } from '@fortawesome/free-solid-svg-icons';

library.add(fas);
export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/train-details" element={<TrainDetails />} />
      </Routes>
    </BrowserRouter>
  );
}
