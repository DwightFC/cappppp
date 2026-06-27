import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';
import { Container, Card, Button, Row, Col } from 'react-bootstrap';

const LoanDetail = () => {
  const { id } = useParams();
  const [loan, setLoan] = useState(null);
  const username = localStorage.getItem('username');
  const password = localStorage.getItem('password');

  useEffect(() => {
    const fetchLoan = async () => {
      try {
        const response = await axios.get(`http://localhost:8000/api/loans/₱{id}/`, {
          auth: { username, password }
        });
        setLoan(response.data);
      } catch (err) {
        console.error(err);
      }
    };
    fetchLoan();
  }, [id, username, password]);

  if (!loan) return (
    <Container fluid className="member-dashboard">
      <div className="member-header">
        <h2>Loading...</h2>
      </div>
    </Container>
  );

  return (
    <Container fluid className="member-dashboard">
      <div className="member-header">
        <div>
          <h2>Loan Details</h2>
          <p className="text-muted mb-0">Detailed information about Loan #{loan.id}</p>
        </div>
        <Button variant="outline-secondary" as={Link} to="/loans">Back to Loans</Button>
      </div>
      <Row className="g-3">
        <Col md={8}>
          <Card className="shadow-sm">
            <Card.Header>Loan Information</Card.Header>
            <Card.Body>
              <Row className="mb-3">
                <Col sm={6}>
                  <strong>Loan ID:</strong> {loan.id}
                </Col>
                <Col sm={6}>
                  <strong>Status:</strong> 
                  <span className={`badge ms-2 ₱{loan.status === 'ACTIVE' ? 'bg-success' : loan.status === 'DEFAULTED' ? 'bg-danger' : 'bg-secondary'}`}>
                    {loan.status}
                  </span>
                </Col>
              </Row>
              <Row className="mb-3">
                <Col sm={6}>
                  <strong>Principal:</strong> ₱{loan.principal}
                </Col>
                <Col sm={6}>
                  <strong>Interest Rate:</strong> {loan.interest_rate}%
                </Col>
              </Row>
              <Row className="mb-3">
                <Col sm={6}>
                  <strong>Total Payable:</strong> ₱{loan.total_payable || 'N/A'}
                </Col>
                <Col sm={6}>
                  <strong>Monthly Due:</strong> ₱{loan.monthly_due || 'N/A'}
                </Col>
              </Row>
              {loan.disbursed_at && (
                <Row className="mb-3">
                  <Col sm={6}>
                    <strong>Disbursed At:</strong> {new Date(loan.disbursed_at).toLocaleString()}
                  </Col>
                  <Col sm={6}>
                    <strong>Application:</strong> #{loan.application?.id || 'N/A'}
                  </Col>
                </Row>
              )}
              {loan.application?.purpose && (
                <Row>
                  <Col>
                    <strong>Purpose:</strong> {loan.application.purpose}
                  </Col>
                </Row>
              )}
            </Card.Body>
          </Card>
        </Col>
        <Col md={4}>
          <Card className="shadow-sm">
            <Card.Header>Quick Actions</Card.Header>
            <Card.Body>
              <Button variant="outline-primary" className="w-100 mb-2" style={{ borderColor: '#9A56BC', color: '#9A56BC' }}>
                Download Statement
              </Button>
              <Button variant="outline-primary" className="w-100 mb-2" style={{ borderColor: '#9A56BC', color: '#9A56BC' }}>
                Make Payment
              </Button>
              <Button variant="outline-secondary" className="w-100" as={Link} to="/dashboard">
                Back to Dashboard
              </Button>
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </Container>
  );
};

export default LoanDetail;
