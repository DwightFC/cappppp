import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { Container, Form, Button, Alert, InputGroup } from 'react-bootstrap';
import '../styles/Auth.css';

const Register = () => {
  const [formData, setFormData] = useState({
    username: '',
    password: '',
    email: '',
    phone_number: '',
    role: 'MEMBER',
  });
  const [idDocument, setIdDocument] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleFileChange = (e) => {
    setIdDocument(e.target.files[0] || null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const payload = new FormData();
    Object.entries(formData).forEach(([key, value]) => {
      payload.append(key, value);
    });
    if (idDocument) {
      payload.append('id_document', idDocument);
    }
    try {
      const response = await axios.post('http://localhost:8000/api/accounts/register/', payload, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      setSuccess('Registered successfully! Please wait for approval.');
      setError('');
      // Clear form
      setFormData({
        username: '',
        password: '',
        email: '',
        phone_number: '',
        role: 'MEMBER'
      });
    } catch (err) {
      console.log('Registration error:', err);
      const errors = err.response?.data;
      if (errors && typeof errors === 'object') {
        const errorMessages = Object.values(errors).flat().join(' ');
        setError(errorMessages || 'Validation errors occurred.');
      } else if (err.response?.status === 400) {
        setError('Bad request - please check your input.');
      } else {
        setError(`Registration failed: ₱{err.message}`);
      }
      setSuccess('');
    }
  };

  return (
    <div className="auth-container">
      <Container className="auth-form">
        <h2 className="auth-title">Join LoanMoto</h2>
        {error && <Alert variant="danger">{error}</Alert>}
        {success && <Alert variant="success">{success}</Alert>}
        <Form onSubmit={handleSubmit}>
          <Form.Group className="mb-3">
            <Form.Label>Username</Form.Label>
            <Form.Control type="text" name="username" value={formData.username} onChange={handleChange} required placeholder="Choose a username" />
          </Form.Group>
          <Form.Group className="mb-3">
            <Form.Label>Password</Form.Label>
            <InputGroup>
              <Form.Control type={showPassword ? 'text' : 'password'} name="password" value={formData.password} onChange={handleChange} required autoComplete="off" placeholder="Create a strong password" />
              <Button variant="outline-secondary" onClick={() => setShowPassword((prev) => !prev)}>
                {showPassword ? 'Hide' : 'Show'}
              </Button>
            </InputGroup>
          </Form.Group>
          <Form.Group className="mb-3">
            <Form.Label>Email</Form.Label>
            <Form.Control type="email" name="email" value={formData.email} onChange={handleChange} required placeholder="your@email.com" />
          </Form.Group>
          <Form.Group className="mb-3">
            <Form.Label>Phone Number</Form.Label>
            <Form.Control type="text" name="phone_number" value={formData.phone_number} onChange={handleChange} placeholder="+1 (555) 123-4567" />
          </Form.Group>
          <Form.Group className="mb-3">
            <Form.Label>Role</Form.Label>
            <Form.Select name="role" value={formData.role} onChange={handleChange}>
              <option value="MEMBER">Member</option>
              <option value="BOOKKEEPER">Bookkeeper</option>
              <option value="TREASURER">Treasurer</option>
              <option value="GM">General Manager</option>
            </Form.Select>
          </Form.Group>
          <Form.Group className="mb-3">
            <Form.Label>Optional ID Upload</Form.Label>
            <Form.Control
              type="file"
              accept="image/*,application/pdf"
              onChange={handleFileChange}
            />
            <Form.Text className="text-muted">Upload a photo of your ID to speed verification (optional).</Form.Text>
          </Form.Group>
          <Button type="submit" className="auth-btn">Register</Button>
        </Form>
        <p className="mt-3 auth-link">Already have an account? <Link to="/login">Login</Link></p>
      </Container>
    </div>
  );
};

export default Register;
