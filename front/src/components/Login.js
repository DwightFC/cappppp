import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Container, Form, Button, Alert, InputGroup } from 'react-bootstrap';
import '../styles/Auth.css';

const Login = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const response = await axios.post('http://localhost:8000/api/accounts/login/', {
        username,
        password
      });
      localStorage.setItem('username', username);
      localStorage.setItem('password', password);
      localStorage.setItem('role', response.data.role);
      navigate('/dashboard');
    } catch (err) {
      setError('Invalid credentials');
    }
  };

  return (
    <div className="auth-container">
      <Container className="auth-shell">
        <div className="auth-brand-panel">
          <img src="/images/header.jpg" alt="LoanMoto dashboard preview" className="auth-brand-image" />
          <div className="auth-brand-overlay">
            <img src="/images/lupa.png" alt="LUPA logo" className="auth-logo" />
            <div>
              <div className="auth-eyebrow">LoanMoto</div>
              <h1>Member lending, managed clearly.</h1>
              <p>Secure access for members, bookkeepers, treasurers, and general managers.</p>
            </div>
          </div>
        </div>

        <div className="auth-form">
          <div className="auth-form-header">
            <span>Account Access</span>
            <h2>Welcome back</h2>
            <p>Sign in with the account assigned by your GM.</p>
          </div>
          {error && <Alert variant="danger">{error}</Alert>}
          <Form onSubmit={handleSubmit}>
            <Form.Group className="mb-3">
              <Form.Label>Username</Form.Label>
              <Form.Control type="text" value={username} onChange={(e) => setUsername(e.target.value)} required placeholder="Enter your username" />
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label>Password</Form.Label>
              <InputGroup>
                <Form.Control type={showPassword ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="off" placeholder="Enter your password" />
                <Button variant="outline-secondary" onClick={() => setShowPassword((prev) => !prev)}>
                  {showPassword ? 'Hide' : 'Show'}
                </Button>
              </InputGroup>
            </Form.Group>
            <Button type="submit" className="auth-btn">Login</Button>
          </Form>
          <div className="auth-help-note">
            Need access? Contact your GM to create or recover your account.
          </div>
          <Button variant="link" className="auth-back-link" onClick={() => navigate('/')}>
            Back to home
          </Button>
        </div>
      </Container>
    </div>
  );
};

export default Login;
