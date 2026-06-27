import React from 'react';
import { Container, Row, Col, Card, Button, ListGroup, Navbar, Nav, Modal } from 'react-bootstrap';

const BookkeeperDashboard = ({
  bookkeeperSection,
  setBookkeeperSection,
  loans,
  selectedLoan,
  setSelectedLoan,
  showLoanModal,
  setShowLoanModal,
  handleLogout,
}) => {
  const disbursedLoans = loans.filter((loan) => loan.status === 'ACTIVE' || loan.status === 'PAID').length;
  const totalDisbursed = loans.filter((loan) => loan.status === 'ACTIVE' || loan.status === 'PAID')
    .reduce((sum, loan) => sum + parseFloat(loan.principal || 0), 0);

  const renderBookkeeperSectionContent = () => {
    switch (bookkeeperSection) {
      case 'dashboard':
        return (
          <>
            <h2 className="mb-4">Dashboard Overview</h2>
            <Row className="g-4 mb-4">
              <Col md={4}>
                <Card className="member-summary-card shadow-sm">
                  <Card.Body>
                    <Card.Title>Total Loans</Card.Title>
                    <h3 style={{ color: '#667eea' }}>{loans.length}</h3>
                  </Card.Body>
                </Card>
              </Col>
              <Col md={4}>
                <Card className="member-summary-card shadow-sm">
                  <Card.Body>
                    <Card.Title>Disbursed Loans</Card.Title>
                    <h3 style={{ color: '#667eea' }}>{disbursedLoans}</h3>
                  </Card.Body>
                </Card>
              </Col>
              <Col md={4}>
                <Card className="member-summary-card shadow-sm">
                  <Card.Body>
                    <Card.Title>Total Disbursed</Card.Title>
                    <h3 style={{ color: '#667eea' }}>₱{totalDisbursed.toFixed(2)}</h3>
                  </Card.Body>
                </Card>
              </Col>
            </Row>
            <Card className="shadow-sm">
              <Card.Header>Recent Loans</Card.Header>
              <ListGroup variant="flush">
                {loans.length === 0 ? (
                  <ListGroup.Item>No loans available.</ListGroup.Item>
                ) : (
                  loans.slice(0, 5).map((loan) => (
                    <ListGroup.Item
                      key={loan.id}
                      className="loan-item"
                      onClick={() => { setSelectedLoan(loan); setShowLoanModal(true); }}
                      style={{ cursor: 'pointer', transition: 'all 0.2s ease' }}
                    >
                      <div className="d-flex justify-content-between align-items-center">
                        <div style={{ flex: 1 }}>
                          <div><strong>Loan #{loan.id}</strong></div>
                          <div className="text-muted" style={{ fontSize: '0.9rem' }}>
                            Applicant: <strong>{loan.application?.user || 'N/A'}</strong> · Principal: ₱{loan.principal} · Status: {loan.status}
                          </div>
                          <div className="text-muted" style={{ fontSize: '0.85rem' }}>
                            Credit Score: <strong style={{ color: loan.application?.credit_score >= 600 ? '#28a745' : loan.application?.credit_score >= 400 ? '#ffc107' : '#dc3545' }}>
                              {loan.application?.credit_score || 'N/A'}
                            </strong>
                          </div>
                        </div>
                        <span className={`badge rounded-pill status-badge ${loan.status === 'ACTIVE' ? 'bg-success' : loan.status === 'PENDING' ? 'bg-warning' : 'bg-secondary'}`}>
                          {loan.status}
                        </span>
                      </div>
                    </ListGroup.Item>
                  ))
                )}
              </ListGroup>
            </Card>
          </>
        );
      case 'disbursements':
        return (
          <>
            <h2 className="mb-4">Disbursements</h2>
            <Card className="shadow-sm">
              <Card.Header>Loan Disbursements</Card.Header>
              <ListGroup variant="flush">
                {loans.filter((loan) => loan.disbursed_at).length === 0 ? (
                  <ListGroup.Item>No disbursements recorded.</ListGroup.Item>
                ) : (
                  loans.filter((loan) => loan.disbursed_at).map((loan) => (
                    <ListGroup.Item
                      key={loan.id}
                      className="loan-item"
                      onClick={() => { setSelectedLoan(loan); setShowLoanModal(true); }}
                      style={{ cursor: 'pointer', transition: 'all 0.2s ease' }}
                    >
                      <div className="d-flex justify-content-between align-items-center">
                        <div style={{ flex: 1 }}>
                          <div><strong>Loan #{loan.id}</strong></div>
                          <div className="text-muted" style={{ fontSize: '0.9rem' }}>
                            Applicant: <strong>{loan.application?.user || 'N/A'}</strong> · Amount: ₱{loan.disbursed_amount || loan.principal} · Disbursed: {new Date(loan.disbursed_at).toLocaleDateString()}
                          </div>
                          <div className="text-muted" style={{ fontSize: '0.85rem' }}>
                            Credit Score: <strong style={{ color: loan.application?.credit_score >= 600 ? '#28a745' : loan.application?.credit_score >= 400 ? '#ffc107' : '#dc3545' }}>
                              {loan.application?.credit_score || 'N/A'}
                            </strong>
                          </div>
                        </div>
                        <span className="badge bg-info">₱{loan.disbursed_amount || loan.principal}</span>
                      </div>
                    </ListGroup.Item>
                  ))
                )}
              </ListGroup>
            </Card>
          </>
        );
      case 'payments':
        return (
          <>
            <h2 className="mb-4">Payments</h2>
            <Card className="shadow-sm">
              <Card.Header>Payment Records</Card.Header>
              <ListGroup variant="flush">
                <ListGroup.Item className="text-muted text-center py-4">
                  Payment management module coming soon...
                </ListGroup.Item>
              </ListGroup>
            </Card>
          </>
        );
      case 'transactions':
        return (
          <>
            <h2 className="mb-4">Transactions</h2>
            <Card className="shadow-sm">
              <Card.Header>Transaction History</Card.Header>
              <ListGroup variant="flush">
                <ListGroup.Item className="text-muted text-center py-4">
                  Transaction history coming soon...
                </ListGroup.Item>
              </ListGroup>
            </Card>
          </>
        );
      case 'reports':
        return (
          <>
            <h2 className="mb-4">Reports</h2>
            <Row className="g-4">
              <Col md={6}>
                <Card className="shadow-sm">
                  <Card.Header>Loan Summary</Card.Header>
                  <Card.Body>
                    <div className="mb-2"><strong>Total Loans:</strong> {loans.length}</div>
                    <div className="mb-2"><strong>Active Loans:</strong> {loans.filter((l) => l.status === 'ACTIVE').length}</div>
                    <div className="mb-2"><strong>Pending:</strong> {loans.filter((l) => l.status === 'PENDING').length}</div>
                    <div><strong>Defaulted:</strong> {loans.filter((l) => l.status === 'DEFAULTED').length}</div>
                  </Card.Body>
                </Card>
              </Col>
              <Col md={6}>
                <Card className="shadow-sm">
                  <Card.Header>Financial Summary</Card.Header>
                  <Card.Body>
                    <div className="mb-2"><strong>Total Principal:</strong> ₱{loans.reduce((sum, l) => sum + parseFloat(l.principal || 0), 0).toFixed(2)}</div>
                    <div className="mb-2"><strong>Total Payable:</strong> ₱{loans.reduce((sum, l) => sum + parseFloat(l.total_payable || 0), 0).toFixed(2)}</div>
                    <div><strong>Total Disbursed:</strong> ₱{totalDisbursed.toFixed(2)}</div>
                  </Card.Body>
                </Card>
              </Col>
            </Row>
          </>
        );
      default:
        return null;
    }
  };

  return (
    <div className="member-dashboard">
      <Navbar expand="lg" className="member-navbar sticky-top">
        <Container fluid style={{ paddingLeft: '0', paddingRight: '0' }}>
          <Navbar.Brand>LoanMoto Bookkeeper</Navbar.Brand>
          <Navbar.Toggle aria-controls="basic-navbar-nav" />
          <Navbar.Collapse id="basic-navbar-nav">
            <Nav className="me-auto">
              <Nav.Link active={bookkeeperSection === 'dashboard'} onClick={() => setBookkeeperSection('dashboard')} className={bookkeeperSection === 'dashboard' ? 'active' : ''}>Dashboard</Nav.Link>
              <Nav.Link active={bookkeeperSection === 'disbursements'} onClick={() => setBookkeeperSection('disbursements')} className={bookkeeperSection === 'disbursements' ? 'active' : ''}>Disbursements</Nav.Link>
              <Nav.Link active={bookkeeperSection === 'payments'} onClick={() => setBookkeeperSection('payments')} className={bookkeeperSection === 'payments' ? 'active' : ''}>Payments</Nav.Link>
              <Nav.Link active={bookkeeperSection === 'transactions'} onClick={() => setBookkeeperSection('transactions')} className={bookkeeperSection === 'transactions' ? 'active' : ''}>Transactions</Nav.Link>
              <Nav.Link active={bookkeeperSection === 'reports'} onClick={() => setBookkeeperSection('reports')} className={bookkeeperSection === 'reports' ? 'active' : ''}>Reports</Nav.Link>
            </Nav>
            <Nav>
              <Nav.Link onClick={handleLogout}>Logout</Nav.Link>
            </Nav>
          </Navbar.Collapse>
        </Container>
      </Navbar>
      <Container fluid style={{ paddingLeft: '20px', paddingRight: '20px', paddingTop: '30px', paddingBottom: '30px', width: '100%' }}>
        <div className="section-content">
          {renderBookkeeperSectionContent()}
        </div>
      </Container>

      <Modal show={showLoanModal} onHide={() => setShowLoanModal(false)} centered size="lg" className="loan-modal">
        <Modal.Header closeButton className="loan-modal-header">
          <Modal.Title>{selectedLoan?.amount_requested ? 'Application' : 'Loan'} Details</Modal.Title>
        </Modal.Header>
        <Modal.Body className="loan-modal-body">
          {selectedLoan && (
            <>
              {selectedLoan.amount_requested && (
                <>
                  <Row className="g-4">
                    <Col md={6}>
                      <div className="loan-detail-item">
                        <div className="detail-label">Application ID</div>
                        <div className="detail-value">#{selectedLoan.id}</div>
                      </div>
                    </Col>
                    <Col md={6}>
                      <div className="loan-detail-item">
                        <div className="detail-label">Status</div>
                        <div className="detail-value">
                          <span className={`badge rounded-pill status-badge ${selectedLoan.status === 'APPROVED' ? 'bg-success' : selectedLoan.status === 'REJECTED' ? 'bg-danger' : 'bg-warning'}`}>
                            {selectedLoan.status}
                          </span>
                        </div>
                      </div>
                    </Col>
                  </Row>
                  <Row className="g-4 mt-2">
                    <Col md={6}>
                      <div className="loan-detail-item">
                        <div className="detail-label">Requested Amount</div>
                        <div className="detail-value">₱{selectedLoan.amount_requested}</div>
                      </div>
                    </Col>
                    <Col md={6}>
                      <div className="loan-detail-item">
                        <div className="detail-label">Purpose</div>
                        <div className="detail-value">{selectedLoan.purpose || 'N/A'}</div>
                      </div>
                    </Col>
                  </Row>
                  {selectedLoan.duration_months && (
                    <Row className="g-4 mt-2">
                      <Col md={6}>
                        <div className="loan-detail-item">
                          <div className="detail-label">Duration</div>
                          <div className="detail-value">{selectedLoan.duration_months} months</div>
                        </div>
                      </Col>
                      <Col md={6}>
                        <div className="loan-detail-item">
                          <div className="detail-label">Interest Type</div>
                          <div className="detail-value">{selectedLoan.interest_type || 'N/A'}</div>
                        </div>
                      </Col>
                    </Row>
                  )}
                  <Row className="g-4 mt-2">
                    <Col md={12}>
                      <div className="loan-detail-item">
                        <div className="detail-label">Application Date</div>
                        <div className="detail-value">{selectedLoan.created_at ? new Date(selectedLoan.created_at).toLocaleString() : 'N/A'}</div>
                      </div>
                    </Col>
                  </Row>
                </>
              )}
              {selectedLoan.principal && !selectedLoan.amount_requested && (
                <>
                  <Row className="g-4">
                    <Col md={6}>
                      <div className="loan-detail-item">
                        <div className="detail-label">Loan ID</div>
                        <div className="detail-value">#{selectedLoan.id}</div>
                      </div>
                    </Col>
                    <Col md={6}>
                      <div className="loan-detail-item">
                        <div className="detail-label">Status</div>
                        <div className="detail-value">
                          <span className={`badge rounded-pill status-badge ${selectedLoan.status === 'ACTIVE' ? 'bg-success' : selectedLoan.status === 'DEFAULTED' ? 'bg-danger' : 'bg-secondary'}`}>
                            {selectedLoan.status}
                          </span>
                        </div>
                      </div>
                    </Col>
                  </Row>
                  <Row className="g-4 mt-2">
                    <Col md={6}>
                      <div className="loan-detail-item">
                        <div className="detail-label">Principal Amount</div>
                        <div className="detail-value">₱{selectedLoan.principal}</div>
                      </div>
                    </Col>
                    <Col md={6}>
                      <div className="loan-detail-item">
                        <div className="detail-label">Interest Rate</div>
                        <div className="detail-value">{selectedLoan.interest_rate || 'N/A'}%</div>
                      </div>
                    </Col>
                  </Row>
                  <Row className="g-4 mt-2">
                    <Col md={12}>
                      <div className="loan-detail-item">
                        <div className="detail-label">Interest Schedule</div>
                        <div className="detail-value">
                          {selectedLoan.application?.interest_type === 'diminishing'
                            ? '1% monthly diminishing rate'
                            : selectedLoan.application?.interest_type === 'flat'
                              ? '1% monthly flat rate'
                              : 'N/A'}
                        </div>
                      </div>
                    </Col>
                  </Row>
                  <Row className="g-4 mt-2">
                    <Col md={6}>
                      <div className="loan-detail-item">
                        <div className="detail-label">Total Payable</div>
                        <div className="detail-value">₱{selectedLoan.total_payable || (parseFloat(selectedLoan.principal) * 1.12).toFixed(2)}</div>
                      </div>
                    </Col>
                    <Col md={6}>
                      <div className="loan-detail-item">
                        <div className="detail-label">Application Date</div>
                        <div className="detail-value">{selectedLoan.created_at ? new Date(selectedLoan.created_at).toLocaleDateString() : 'N/A'}</div>
                      </div>
                    </Col>
                  </Row>
                  {selectedLoan.disbursed_at && (
                    <Row className="g-4 mt-2">
                      <Col md={6}>
                        <div className="loan-detail-item">
                          <div className="detail-label">Disbursement Date</div>
                          <div className="detail-value">{new Date(selectedLoan.disbursed_at).toLocaleDateString()}</div>
                        </div>
                      </Col>
                      <Col md={6}>
                        <div className="loan-detail-item">
                          <div className="detail-label">Disbursement Amount</div>
                          <div className="detail-value">₱{selectedLoan.disbursed_amount || selectedLoan.principal}</div>
                        </div>
                      </Col>
                    </Row>
                  )}
                </>
              )}
            </>
          )}
        </Modal.Body>
        <Modal.Footer className="loan-modal-footer">
          <Button variant="secondary" onClick={() => setShowLoanModal(false)}>Close</Button>
        </Modal.Footer>
      </Modal>
    </div>
  );
};

export default BookkeeperDashboard;
