import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Landing from './components/Landing';
import Login from './components/Login';
import Register from './components/Register';
import LoanList from './components/LoanList';
import LoanDetail from './components/LoanDetail';
import Dashboard from './components/Dashboard';
import './App.css';

function App() {
  return (
    <Router>
      <div className="App">
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/loans" element={<LoanList />} />
          <Route path="/loans/:id" element={<LoanDetail />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;
