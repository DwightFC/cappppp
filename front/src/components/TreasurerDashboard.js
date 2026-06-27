import React from 'react';
import { Container, Row, Col, Card, Button, ListGroup } from 'react-bootstrap';

const TreasurerDashboard = ({ loans, handleLogout }) => {
  const totalPrincipal = loans.reduce((sum, loan) => sum + parseFloat(loan.principal || 0), 0);
  const totalPayable = loans.reduce((sum, loan) => sum + parseFloat(loan.total_payable || 0), 0);

  return (
    <Container fluid className="member-dashboard">
      <div className="member-header">
        <div>
          <h2>Financial Overview</h2>
          <p className="text-muted mb-0">Monitor loan portfolio and financial metrics.</p>
        </div>
        <Button variant="outline-danger" onClick={handleLogout}>Logout</Button>
      </div>
      <Row className="g-3 mb-4">
        <Col md={4}>
          <Card className="member-summary-card shadow-sm">
            <Card.Body>
              <Card.Title>Total Principal</Card.Title>
              <h3 style={{ color: '#9A56BC' }}>₱{totalPrincipal.toFixed(2)}</h3>
            </Card.Body>
          </Card>
        </Col>
        <Col md={4}>
          <Card className="member-summary-card shadow-sm">
            <Card.Body>
              <Card.Title>Total Payable</Card.Title>
              <h3 style={{ color: '#9A56BC' }}>₱{totalPayable.toFixed(2)}</h3>
            </Card.Body>
          </Card>
        </Col>
        <Col md={4}>
          <Card className="member-summary-card shadow-sm">
            <Card.Body>
              <Card.Title>Total Loans</Card.Title>
              <h3 style={{ color: '#9A56BC' }}>{loans.length}</h3>
            </Card.Body>
          </Card>
        </Col>
      </Row>
      <Card className="shadow-sm">
        <Card.Header>All Loans</Card.Header>
        <ListGroup variant="flush">
          {loans.length === 0 ? (
            <ListGroup.Item>No loans available.</ListGroup.Item>
          ) : (
            loans.map((loan) => (
              <ListGroup.Item key={loan.id}>
                <div>
                  <div><strong>Loan #{loan.id}</strong> · Status: {loan.status}</div>
                  <div className="text-muted">Principal: ₱{loan.principal} · Total Payable: ₱{loan.total_payable || 'N/A'}</div>
                </div>
              </ListGroup.Item>
            ))
          )}
        </ListGroup>
      </Card>
    </Container>
  );
};

export default TreasurerDashboard;
