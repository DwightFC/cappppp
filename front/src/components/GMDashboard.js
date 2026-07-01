import React from 'react';
import { Container, Card, Button, ListGroup, Table, Modal } from 'react-bootstrap';

const GM_SECTIONS = [
  { key: 'dashboard', label: 'Dashboard', title: 'Welcome, GM', description: 'Portfolio pulse, approvals, and risk posture.', icon: 'D' },
  { key: 'loans', label: 'Loans', title: 'Loan Approvals', description: 'Review borrower applications and decisions.', icon: 'L' },
  { key: 'accounts', label: 'Accounts', title: 'Account Applications', description: 'Verify members and manage account access.', icon: 'A' },
  { key: 'reports', label: 'Reports', description: 'Generate and review operational reports.', icon: 'R' },
  { key: 'analytics', label: 'Analytics', description: 'Inspect portfolio health and performance.', icon: 'N' },
  { key: 'system_logs', label: 'System Logs', description: 'Audit recent activity and system events.', icon: 'S' },
  { key: 'profile', label: 'Profile', description: 'View your administrative account.', icon: 'P' },
];

const SECTION_TITLES = GM_SECTIONS.reduce((titles, section) => {
  titles[section.key] = section.title || section.label;
  return titles;
}, {});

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
}) => {
  const gmSection = SECTION_TITLES[activeSection] ? activeSection : 'dashboard';
  const activeSectionMeta = GM_SECTIONS.find((section) => section.key === gmSection) || GM_SECTIONS[0];
  const closeRiskModal = () => {
    setShowRiskModal(false);
    setSelectedRiskCategory(null);
  };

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
                  <strong>GM Board</strong>
                </div>
              </div>
              <ListGroup variant="flush" className="sidebar-nav">
                {GM_SECTIONS.filter(({ key }) => key !== 'profile').map(({ key, label, description, icon }) => (
                  <ListGroup.Item key={key} action active={gmSection === key} onClick={() => setActiveSection(key)} className="gm-nav-item">
                    <span className="gm-nav-icon" aria-hidden="true">{icon}</span>
                    <span>
                      <strong>{label}</strong>
                      <small>{description}</small>
                    </span>
                  </ListGroup.Item>
                ))}
              </ListGroup>
              <div className="gm-sidebar-actions">
                <Button variant="outline-primary" className="w-100 sidebar-profile-button" onClick={() => setActiveSection('profile')}>
                  Profile
                </Button>
                <Button variant="outline-danger" className="w-100" onClick={handleLogout}>
                  Logout
                </Button>
              </div>
            </Card.Body>
          </Card>
        </aside>

        <main className="admin-main-col">
          <div className="content-area">
            <div className="dashboard-topbar admin-topbar gm-topbar">
              <div className="page-title">
                <div className="gm-eyebrow">General Manager</div>
                <h2 className="mb-1">{SECTION_TITLES[gmSection]}</h2>
                <p className="text-muted mb-0">{activeSectionMeta.description}</p>
              </div>
              <div className="gm-topbar-actions">
                <Button variant="outline-secondary" onClick={() => setActiveSection('reports')}>Reports</Button>
                <Button variant="outline-danger" onClick={handleLogout}>Logout</Button>
              </div>
            </div>
            {renderSectionContent()}
          </div>

          <Modal show={showRiskModal} onHide={closeRiskModal} centered size="lg">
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
                        <td>&#8369;{parseFloat(app.amount_requested || 0).toFixed(2)}</td>
                        <td>{app.applied_at ? new Date(app.applied_at).toLocaleDateString() : <>&mdash;</>}</td>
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
              <Button variant="secondary" onClick={closeRiskModal}>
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
