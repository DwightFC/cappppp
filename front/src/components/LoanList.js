import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { Container, ListGroup, Button, Card } from 'react-bootstrap';

const LoanList = () => {
  const [loans, setLoans] = useState([]);
  const username = localStorage.getItem('username');
  const password = localStorage.getItem('password');
  const role = localStorage.getItem('role');

  useEffect(() => {
    const fetchLoans = async () => {
      try {
        const response = await axios.get('http://localhost:8000/api/loans/', {
          auth: { username, password }
        });
        setLoans(response.data);
      } catch (err) {
        console.error(err);
      }
    };
    fetchLoans();
  }, [username, password]);

  return (
    <Container fluid className="member-dashboard">
      <div className="member-header">
        <div>
          <h2>My Loans</h2>
          <p className="text-muted mb-0">View all your loan records and details.</p>
        </div>
        {role === 'GM' && <Button variant="outline-secondary" as={Link} to="/dashboard">Admin Dashboard</Button>}
      </div>
      <Card className="shadow-sm">
        <Card.Header>Loan Records</Card.Header>
        <ListGroup variant="flush">
          {loans.length === 0 ? (
            <ListGroup.Item>No loans found.</ListGroup.Item>
          ) : (
            loans.map(loan => (
              <ListGroup.Item key={loan.id} className="d-flex justify-content-between align-items-center">
                <div>
                  <div><strong>Loan #{loan.id}</strong></div>
                  <div className="text-muted">Principal: ₱{loan.principal} · Status: {loan.status}</div>
                  {loan.disbursed_at && (
                    <div className="small text-muted">Approved: {new Date(loan.disbursed_at).toLocaleString()}</div>
                  )}
                </div>
                <Button as={Link} to={`/loans/₱{loan.id}`} style={{ backgroundColor: '#9A56BC', borderColor: '#9A56BC' }}>
                  View Details
                </Button>
              </ListGroup.Item>
            ))
          )}
        </ListGroup>
      </Card>
    </Container>
  );
};

export default LoanList;
