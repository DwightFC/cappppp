import React from 'react';
import { Container, Card, Button, ListGroup, Table, Modal } from 'react-bootstrap';

const GMDashboard = ({
  activeSection,
  setActiveSection,
  handleLogout,
  renderSectionContent,
  selectedRiskLabel,
  selectedRiskApplications,
  showRiskModal,
  setShowRiskModal,
  setSelectedRiskCategory,
  showBorrowerModal,
  username,
  password,
}) => {
  const gmSection = ['dashboard', 'loans', 'accounts', 'reports', 'analytics', 'system_logs', 'profile'].includes(activeSection) ? activeSection : 'dashboard';

  return (
    <Container fluid className="admin-dashboard">
      <div className="gm-layout">
        <aside className="admin-sidebar-col">
          <Card className="sidebar-card shadow-sm">
            <Card.Body>
              <div className="admin-sidebar-logo">
                <div className="admin-logo-mark">L</div>
                <div>
                  <div className="text-muted">LoanMoto</div>
                  <strong>Admin</strong>
                </div>
              </div>
              <ListGroup variant="flush" className="sidebar-nav">
                <ListGroup.Item action active={gmSection === 'dashboard'} onClick={() => setActiveSection('dashboard')}>
                  Dashboard
                </ListGroup.Item>
                <ListGroup.Item action active={gmSection === 'loans'} onClick={() => setActiveSection('loans')}>
                  Loans
                </ListGroup.Item>
                <ListGroup.Item action active={gmSection === 'accounts'} onClick={() => setActiveSection('accounts')}>
                  Accounts
                </ListGroup.Item>
                <ListGroup.Item action active={gmSection === 'reports'} onClick={() => setActiveSection('reports')}>
                  Reports
                </ListGroup.Item>
                <ListGroup.Item action active={gmSection === 'analytics'} onClick={() => setActiveSection('analytics')}>
                  Analytics
                </ListGroup.Item>
                <ListGroup.Item action active={gmSection === 'system_logs'} onClick={() => setActiveSection('system_logs')}>
                  System Logs
                </ListGroup.Item>
              </ListGroup>
              <div className="mt-4">
                <Button variant="outline-danger" className="w-100 mb-2" onClick={handleLogout}>
                  Logout
                </Button>
                <Button variant="outline-primary" className="w-100 sidebar-profile-button" onClick={() => setActiveSection('profile')}>
                  <span className="me-2">👤</span> Profile
                </Button>
              </div>
            </Card.Body>
          </Card>
        </aside>

        <main className="admin-main-col">
          <div className="content-area">
            <div className="dashboard-topbar admin-topbar d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center mb-4">
              <div className="page-title">
                <h2 className="mb-1">{gmSection === 'dashboard' ? 'Welcome, GM' : gmSection === 'loans' ? 'Loan Approvals' : gmSection === 'accounts' ? 'Account Applications' : gmSection === 'system_logs' ? 'System Logs' : gmSection === 'profile' ? 'Profile' : gmSection.charAt(0).toUpperCase() + gmSection.slice(1)}</h2>
                <p className="text-muted mb-0">Manage applications, approvals, and system activity from one place.</p>
              </div>
              <Button variant="outline-secondary" className="mt-3 mt-md-0" onClick={handleLogout}>Logout</Button>
            </div>
            {renderSectionContent()}
          </div>

          <Modal show={showRiskModal} onHide={() => { setShowRiskModal(false); setSelectedRiskCategory(null); }} centered size="lg">
            <Modal.Header closeButton style={{ borderBottom: '2px solid #f0f1ff' }}>
              <Modal.Title style={{ color: '#3b4cca', fontWeight: 'bold' }}>
                {selectedRiskLabel ? `${selectedRiskLabel} Applications` : 'Risk Details'}
              </Modal.Title>
            </Modal.Header>
            <Modal.Body style={{ paddingTop: '1.5rem' }}>
              <div className="mb-4">
                <div className="text-muted small">Detailed list of applications that match the selected risk category.</div>
                <div className="mt-3 d-flex justify-content-between align-items-center">
                  <div>
                    <span className="fw-semibold">{selectedRiskApplications.length}</span> applications
                  </div>
                  {selectedRiskApplications.length === 0 && <span className="badge bg-secondary">Awaiting assessment</span>}
                </div>
              </div>
              {selectedRiskApplications.length === 0 ? (
                <div className="text-center py-4 text-muted">No applications found for this risk group.</div>
              ) : (
                <Table responsive hover className="mb-0">
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Borrower</th>
                      <th>Amount</th>
                      <th>Submitted</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedRiskApplications.map((app) => (
                      <tr key={app.id}>
                        <td>{app.id}</td>
                        <td>{app.user || app.username || 'Unknown'}</td>
                        <td>₱{parseFloat(app.amount_requested || 0).toFixed(2)}</td>
                        <td>{app.applied_at ? new Date(app.applied_at).toLocaleDateString() : '—'}</td>
                        <td>
                          <span className={`badge rounded-pill status-badge ${app.status === 'PENDING' ? 'bg-warning text-dark' : app.status === 'APPROVED' ? 'bg-success' : app.status === 'REJECTED' ? 'bg-danger' : 'bg-secondary'}`}>
                            {app.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              )}
            </Modal.Body>
            <Modal.Footer>
              <Button variant="secondary" onClick={() => { setShowRiskModal(false); setSelectedRiskCategory(null); }}>
                Close
              </Button>
            </Modal.Footer>
          </Modal>


        </main>
      </div>
    </Container>
  );
};

export default GMDashboard;
