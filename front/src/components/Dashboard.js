import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Container, Row, Col, Card, Button, ListGroup, Form, Alert, Nav, InputGroup, Table, Modal } from 'react-bootstrap';
import MemberDashboard from './MemberDashboard';
import BookkeeperDashboard from './BookkeeperDashboard';
import TreasurerDashboard from './TreasurerDashboard';
import GMDashboard from './GMDashboard';
import '../styles/Dashboard.css';

const Dashboard = () => {
  const navigate = useNavigate();
  const [loans, setLoans] = useState([]);
  const [users, setUsers] = useState([]);
  const [applications, setApplications] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [auditCategory, setAuditCategory] = useState('Relevant');
  const [auditRoleFilter, setAuditRoleFilter] = useState('All');
  const [amount, setAmount] = useState('');
  const [purpose, setPurpose] = useState('');
  const [loanType, setLoanType] = useState('PERSONAL');
  const loanTypeLabels = {
    PERSONAL: 'Personal Loan',
    EMERGENCY: 'Emergency Loan',
    BUSINESS: 'Business Loan',
  };
  const [durationMonths, setDurationMonths] = useState('12');
  const [interestType, setInterestType] = useState('flat');
  const [message, setMessage] = useState('');
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [profile, setProfile] = useState({ username: '', email: '', phone_number: '', credit_score: null, credit_rating: '' });
  const [profileMessage, setProfileMessage] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [activeSection, setActiveSection] = useState('dashboard');
  const [loanStatusFilter, setLoanStatusFilter] = useState('PENDING');
  const [loanSearch, setLoanSearch] = useState('');
  const [selectedBorrower, setSelectedBorrower] = useState(null);
  const [selectedApplication, setSelectedApplication] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [showBorrowerModal, setShowBorrowerModal] = useState(false);
  const [selectedReport, setSelectedReport] = useState(null);
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportStartDate, setReportStartDate] = useState('');
  const [reportEndDate, setReportEndDate] = useState('');
  const [analyticsDetail, setAnalyticsDetail] = useState(null);
  const [showAnalyticsDetailModal, setShowAnalyticsDetailModal] = useState(false);
  const [accountSearch, setAccountSearch] = useState('');
  const [accountStatusFilter, setAccountStatusFilter] = useState('All');
  const [accountTab, setAccountTab] = useState('PENDING');
  const [selectedLoan, setSelectedLoan] = useState(null);
  const [showLoanModal, setShowLoanModal] = useState(false);
  const [selectedRiskCategory, setSelectedRiskCategory] = useState(null);
  const [showRiskModal, setShowRiskModal] = useState(false);
  const [analyticsSummary, setAnalyticsSummary] = useState(null);

  const getRiskScore = (item) => {
    const candidate = item?.risk_score_snapshot ?? item?.credit_score;
    const numericScore = Number(candidate);
    return Number.isFinite(numericScore) ? numericScore : null;
  };

  const getRiskBand = (score, rating) => {
    if (score != null && Number.isFinite(Number(score))) {
      const numericScore = Number(score);
      if (numericScore >= 600) return 'LOW';
      if (numericScore >= 400) return 'MEDIUM';
      return 'HIGH';
    }

    if (rating) {
      const normalizedRating = String(rating).trim().toLowerCase();
      if (normalizedRating === 'excellent' || normalizedRating === 'good') return 'LOW';
      if (normalizedRating === 'fair') return 'MEDIUM';
      if (normalizedRating === 'poor') return 'HIGH';
    }

    return 'UNSCORED';
  };

  const getRiskLabel = (score, rating) => {
    const band = getRiskBand(score, rating);
    if (band === 'LOW') return 'Low Risk';
    if (band === 'MEDIUM') return 'Medium Risk';
    if (band === 'HIGH') return 'High Risk';
    return 'Unscored';
  };

  const getRiskColor = (score, rating) => {
    const band = getRiskBand(score, rating);
    if (band === 'LOW') return '#28a745';
    if (band === 'MEDIUM') return '#ffc107';
    if (band === 'HIGH') return '#dc3545';
    return '#6c757d';
  };

  const getRiskApplications = (category) => {
    if (category === 'HIGH') return applications.filter(app => getRiskBand(getRiskScore(app), app.credit_rating) === 'HIGH');
    if (category === 'MEDIUM') return applications.filter(app => getRiskBand(getRiskScore(app), app.credit_rating) === 'MEDIUM');
    if (category === 'LOW') return applications.filter(app => getRiskBand(getRiskScore(app), app.credit_rating) === 'LOW');
    if (category === 'UNSCORED') return applications.filter(app => getRiskBand(getRiskScore(app), app.credit_rating) === 'UNSCORED');
    return [];
  };

  const selectedRiskLabel = selectedRiskCategory === 'HIGH'
    ? 'High Risk'
    : selectedRiskCategory === 'MEDIUM'
      ? 'Medium Risk'
      : selectedRiskCategory === 'LOW'
        ? 'Low Risk'
        : selectedRiskCategory === 'UNSCORED'
          ? 'Unscored'
          : '';
  const selectedRiskApplications = selectedRiskCategory ? getRiskApplications(selectedRiskCategory) : [];

  const [bookkeeperSection, setBookkeeperSection] = useState('dashboard');
  const [applicationPayments, setApplicationPayments] = useState({}); // { [appId]: amountPaid }
  const [editingPayment, setEditingPayment] = useState(false);
  const [tempAmountPaid, setTempAmountPaid] = useState(0);
  const username = localStorage.getItem('username');
  const password = localStorage.getItem('password');
  const role = localStorage.getItem('role');

  console.log('Dashboard role:', role);

  useEffect(() => {
    const fetchData = async () => {
      const auth = { auth: { username, password } };
      try {
        if (role === 'GM') {
          const [loansRes, usersRes, appsRes, auditRes] = await Promise.all([
            axios.get('http://localhost:8000/api/loans/', auth),
            axios.get('http://localhost:8000/api/accounts/users/', auth),
            axios.get('http://localhost:8000/api/loans/applications/', auth),
            axios.get('http://localhost:8000/api/audit/', auth),
          ]);
          const analyticsRes = await axios.get('http://localhost:8000/api/analytics/dashboard/', auth);
          setLoans(loansRes.data);
          setUsers(usersRes.data);
          setApplications(appsRes.data);
          setAnalyticsSummary(analyticsRes.data);
          const paymentTracking = {};
          appsRes.data.forEach((app) => {
            if (app.amount_paid) paymentTracking[app.id] = parseFloat(app.amount_paid);
          });
          setApplicationPayments(paymentTracking);
          setAuditLogs(auditRes.data);
        } else if (role === 'MEMBER') {
          const [loansRes, appsRes, profileRes, notificationsRes] = await Promise.all([
            axios.get('http://localhost:8000/api/loans/', auth),
            axios.get('http://localhost:8000/api/loans/applications/', auth),
            axios.get('http://localhost:8000/api/accounts/me/', auth),
            axios.get('http://localhost:8000/api/notifications/', auth),
          ]);
          setLoans(loansRes.data);
          setApplications(appsRes.data);
          setProfile(profileRes.data);
          setNotifications(notificationsRes.data);
          const paymentTracking = {};
          appsRes.data.forEach((app) => {
            if (app.amount_paid) paymentTracking[app.id] = parseFloat(app.amount_paid);
          });
          setApplicationPayments(paymentTracking);
        }
      } catch (error) {
        console.error('Failed to fetch dashboard data', error);
      }
    };

    fetchData();
  }, [username, password, role]);

  const handleLogout = async () => {
    localStorage.removeItem('username');
    localStorage.removeItem('password');
    localStorage.removeItem('role');
    navigate('/login');
  };

  const openAnalyticsDetail = (detail) => {
    setAnalyticsDetail(detail);
    setShowAnalyticsDetailModal(true);
  };

  const approveUser = async (userId) => {
    try {
      await axios.post(`http://localhost:8000/api/accounts/verify/${userId}/approve/`, {}, { auth: { username, password } });
      // Refresh users
      const usersRes = await axios.get('http://localhost:8000/api/accounts/users/', { auth: { username, password } });
      setUsers(usersRes.data);
    } catch (err) {
      console.error(err);
    }
  };

  const approveLoan = async (appId) => {
    try {
      await axios.post(`http://localhost:8000/api/loans/${appId}/approve/`, {}, { auth: { username, password } });
      // Refresh applications and loans
      const [appsRes, loansRes] = await Promise.all([
        axios.get('http://localhost:8000/api/loans/applications/', { auth: { username, password } }),
        axios.get('http://localhost:8000/api/loans/', { auth: { username, password } })
      ]);
      setApplications(appsRes.data);
      const payments = {};
      appsRes.data.forEach(app => {
        if (app.amount_paid) payments[app.id] = parseFloat(app.amount_paid);
      });
      setApplicationPayments(payments);
      setLoans(loansRes.data);
    } catch (err) {
      console.error(err);
    }
  };

  const rejectLoan = async (appId) => {
    try {
      await axios.post(`http://localhost:8000/api/loans/${appId}/reject/`, {}, { auth: { username, password } });
      const [appsRes, loansRes] = await Promise.all([
        axios.get('http://localhost:8000/api/loans/applications/', { auth: { username, password } }),
        axios.get('http://localhost:8000/api/loans/', { auth: { username, password } })
      ]);
      setApplications(appsRes.data);
      const payments = {};
      appsRes.data.forEach(app => {
        if (app.amount_paid) payments[app.id] = parseFloat(app.amount_paid);
      });
      setApplicationPayments(payments);
      setLoans(loansRes.data);
    } catch (err) {
      console.error(err);
    }
  };

  const getFilteredLoanApplications = () => {
    const start = reportStartDate ? new Date(reportStartDate) : null;
    const end = reportEndDate ? new Date(reportEndDate) : null;
    return applications.filter((app) => {
      if (!app.applied_at) return false;
      const appDate = new Date(app.applied_at);
      if (start && appDate < start) return false;
      if (end && appDate > end) return false;
      return true;
    });
  };

  const getLoanReportSummary = () => {
    const loanApps = getFilteredLoanApplications();
    const totalVolume = loanApps.reduce((sum, app) => sum + parseFloat(app.amount_requested || 0), 0);
    const averageAmount = loanApps.length > 0 ? totalVolume / loanApps.length : 0;
    return {
      count: loanApps.length,
      totalVolume: `₱${totalVolume.toFixed(2)}`,
      averageAmount: `₱${averageAmount.toFixed(2)}`,
      applications: loanApps,
    };
  };

  const getReportPreviewRows = (report) => {
    const periodLabel = reportStartDate || reportEndDate ? `${reportStartDate || 'Start'} – ${reportEndDate || 'End'}` : 'All dates';
    switch (report?.type) {
      case 'Loan': {
        const summary = getLoanReportSummary();
        return [
          ['Preview Period', periodLabel],
          ['Loan Count', summary.count],
          ['Total Volume', summary.totalVolume],
          ['Average Amount', summary.averageAmount],
        ];
      }
      case 'Approval':
        return [
          ['Preview Period', periodLabel],
          ['Approvals', '18'],
          ['Pending', '5'],
          ['Approval Rate', '78%'],
        ];
      case 'User Activity':
        return [
          ['Preview Period', periodLabel],
          ['Active Users', '84'],
          ['Login Events', '320'],
          ['New Registrations', '12'],
        ];
      default:
        return [
          ['Preview Period', periodLabel],
          ['Entries', '42'],
          ['Notes', 'Latest system activity included.'],
        ];
    }
  };

  const getReportCsvRows = (report) => {
    const previewRows = getReportPreviewRows(report);
    const rows = [['Metric', 'Value'], ...previewRows];
    if (report?.type === 'Loan') {
      const loanApps = getFilteredLoanApplications();
      rows.push([]);
      rows.push(['Application ID', 'Borrower', 'Amount', 'Credit Score', 'Risk Level', 'Status', 'Submitted', 'Purpose']);
      loanApps.forEach((app) => {
        const riskScore = getRiskScore(app);
        const riskLabel = getRiskLabel(riskScore, app.credit_rating);
        rows.push([
          app.id || 'N/A',
          app.user || app.username || 'Unknown',
          `₱${parseFloat(app.amount_requested || 0).toFixed(2)}`,
          app.credit_score || 'N/A',
          riskLabel,
          app.status || 'N/A',
          app.applied_at ? new Date(app.applied_at).toLocaleString() : 'N/A',
          app.purpose || 'N/A',
        ]);
      });
    }
    return rows;
  };

  const formatCsv = (rows) => {
    return rows.map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')).join('\n');
  };

  const saveProfile = async (e) => {
    e.preventDefault();
    if (newPassword && newPassword !== confirmPassword) {
      setProfileMessage('New passwords do not match.');
      return;
    }

    const isChangingSensitive = profile.username !== username || newPassword;
    if (isChangingSensitive && !currentPassword) {
      setProfileMessage('Current password is required when changing username or password.');
      return;
    }

    const payload = {
      username: profile.username,
      email: profile.email,
      phone_number: profile.phone_number,
    };

    if (newPassword) {
      payload.password = newPassword;
    }

    try {
      const authPassword = isChangingSensitive ? currentPassword : password;
      const res = await axios.patch('http://localhost:8000/api/accounts/me/', payload, { auth: { username, password: authPassword } });
      setProfile(res.data);
      setProfileMessage('Profile updated successfully!');
      if (newPassword) {
        localStorage.setItem('password', newPassword);
        setNewPassword('');
        setConfirmPassword('');
        setCurrentPassword('');
      }
      if (payload.username && payload.username !== username) {
        localStorage.setItem('username', payload.username);
      }
    } catch (err) {
      let errorMsg = 'Failed to update profile.';
      if (err.response?.data) {
        const data = err.response.data;
        if (typeof data === 'string') {
          errorMsg = data;
        } else if (Array.isArray(data)) {
          errorMsg = data.join(' ');
        } else if (typeof data === 'object') {
          const details = [];
          Object.values(data).forEach((value) => {
            if (Array.isArray(value)) {
              details.push(value.join(' '));
            } else if (typeof value === 'string') {
              details.push(value);
            }
          });
          if (details.length) {
            errorMsg = details.join(' ');
          } else if (data.detail) {
            errorMsg = data.detail;
          }
        }
      } else if (err.request) {
        errorMsg = 'No response from the server.';
      } else if (err.message) {
        errorMsg = err.message;
      }
      if (err.response?.status === 401) {
        localStorage.removeItem('username');
        localStorage.removeItem('password');
        localStorage.removeItem('role');
        navigate('/login');
        return;
      }
      setProfileMessage(errorMsg);
    }
  };

  const renderProfileSection = () => {
    const score = profile.credit_score != null ? profile.credit_score : 'N/A';
    const rating = profile.credit_rating || 'N/A';
    const riskLabel = getRiskLabel(profile.credit_score, profile.credit_rating);
    const scoreColor = profile.credit_score == null ? '#6c757d' : profile.credit_score >= 600 ? '#28a745' : profile.credit_score >= 400 ? '#ffc107' : '#dc3545';

    return (
      <Row className="g-4">
        <Col lg={7}>
          <Card className="shadow-sm">
            <Card.Header>Profile</Card.Header>
            <Card.Body>
              {profileMessage && <Alert variant={profileMessage.includes('success') ? 'success' : 'danger'}>{profileMessage}</Alert>}
              <Form onSubmit={saveProfile}>
                <Row className="g-3">
                  <Col md={6}>
                    <Form.Group className="mb-3">
                      <Form.Label>Username</Form.Label>
                      <Form.Control type="text" value={profile.username || username} onChange={(e) => setProfile({ ...profile, username: e.target.value })} required />
                    </Form.Group>
                  </Col>
                  <Col md={6}>
                    <Form.Group className="mb-3">
                      <Form.Label>Member Since</Form.Label>
                      <Form.Control type="text" value={profile.created_at ? new Date(profile.created_at).toLocaleDateString() : 'N/A'} readOnly plaintext />
                    </Form.Group>
                  </Col>
                </Row>
                <Form.Group className="mb-3">
                  <Form.Label>Email</Form.Label>
                  <Form.Control type="email" value={profile.email || ''} onChange={(e) => setProfile({ ...profile, email: e.target.value })} />
                </Form.Group>
                <Form.Group className="mb-3">
                  <Form.Label>Phone Number</Form.Label>
                  <Form.Control type="text" value={profile.phone_number || ''} onChange={(e) => setProfile({ ...profile, phone_number: e.target.value })} />
                </Form.Group>
                <Form.Group className="mb-3">
                  <Form.Label>Verification Status</Form.Label>
                  <Form.Control type="text" value={profile.verification_status || 'Unknown'} readOnly plaintext />
                </Form.Group>
                <Form.Group className="mb-3">
                  <Form.Label>Credit Score</Form.Label>
                  <Form.Control type="text" value={profile.credit_score != null ? profile.credit_score : 'N/A'} readOnly plaintext />
                </Form.Group>
                <Form.Group className="mb-3">
                  <Form.Label>Credit Rating</Form.Label>
                  <Form.Control type="text" value={profile.credit_rating || 'N/A'} readOnly plaintext />
                </Form.Group>
                <Form.Group className="mb-3">
                  <Form.Label>Risk Level</Form.Label>
                  <Form.Control type="text" value={getRiskLabel(profile.credit_score, profile.credit_rating)} readOnly plaintext />
                </Form.Group>
                {(profile.username !== username || newPassword) && (
                  <Form.Group className="mb-3">
                    <Form.Label>Current Password</Form.Label>
                    <InputGroup>
                      <Form.Control
                        key="current-password"
                        type={showPassword ? 'text' : 'password'}
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        required
                        autoComplete="off"
                        data-form-type="other"
                      />
                      <Button variant="outline-secondary" onClick={() => setShowPassword((prev) => !prev)}>
                        {showPassword ? 'Hide' : 'Show'}
                      </Button>
                    </InputGroup>
                  </Form.Group>
                )}
                <Form.Group className="mb-3">
                  <Form.Label>New Password</Form.Label>
                  <InputGroup>
                    <Form.Control type={showPassword ? 'text' : 'password'} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="Leave blank to keep current password" autoComplete="off" />
                    <Button variant="outline-secondary" onClick={() => setShowPassword((prev) => !prev)}>
                      {showPassword ? 'Hide' : 'Show'}
                    </Button>
                  </InputGroup>
                </Form.Group>
                <Form.Group className="mb-3">
                  <Form.Label>Confirm New Password</Form.Label>
                  <InputGroup>
                    <Form.Control type={showPassword ? 'text' : 'password'} value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder="Repeat new password" autoComplete="off" />
                    <Button variant="outline-secondary" onClick={() => setShowPassword((prev) => !prev)}>
                      {showPassword ? 'Hide' : 'Show'}
                    </Button>
                  </InputGroup>
                </Form.Group>
                <Button type="submit" style={{ backgroundColor: '#9A56BC', borderColor: '#9A56BC' }}>Save Profile</Button>
              </Form>
            </Card.Body>
          </Card>
        </Col>

        <Col lg={5}>
          <Card className="shadow-sm h-100">
            <Card.Header>Credit Score</Card.Header>
            <Card.Body>
              <div className="d-flex align-items-center justify-content-between mb-3">
                <div>
                  <div className="text-muted">Current Borrower Score</div>
                  <h2 className="mb-0" style={{ color: scoreColor }}>{score}</h2>
                </div>
                <span className="badge rounded-pill status-badge" style={{ backgroundColor: scoreColor }}>{rating}</span>
              </div>
              <div className="mb-3 text-muted">
                Your profile score is the stored credit score from your account record. The risk label below reflects your current rating.
              </div>
              <div className="d-flex justify-content-between align-items-center">
                <span className="text-muted">Risk Level</span>
                <strong style={{ color: scoreColor }}>{riskLabel}</strong>
              </div>
            </Card.Body>
          </Card>
        </Col>
      </Row>
    );
  };

  const renderGMdashboard = () => {
    const gmSection = ['dashboard', 'loans', 'accounts', 'reports', 'analytics', 'system_logs', 'profile'].includes(activeSection) ? activeSection : 'dashboard';
    const totalApplications = applications.length;
    const pendingApprovals = applications.filter(app => app.status === 'PENDING').length;
    const overdueLoans = loans.filter(loan => loan.status === 'DEFAULTED').length;
    const expectedCashFlow = loans.reduce((sum, loan) => sum + parseFloat(loan.monthly_due || 0), 0).toFixed(2);
    const recentApplications = [...applications]
      .sort((a, b) => new Date(b.applied_at || b.created_at || 0) - new Date(a.applied_at || a.created_at || 0))
      .slice(0, 4);

    // Calculate risk categories for Loan Risk Overview
    const highRiskLoans = applications.filter(app => getRiskBand(getRiskScore(app), app.credit_rating) === 'HIGH').length;
    const mediumRiskLoans = applications.filter(app => getRiskBand(getRiskScore(app), app.credit_rating) === 'MEDIUM').length;
    const lowRiskLoans = applications.filter(app => getRiskBand(getRiskScore(app), app.credit_rating) === 'LOW').length;
    const noRiskDataLoans = applications.length - highRiskLoans - mediumRiskLoans - lowRiskLoans;

    // Calculate overdue details for Overdue Summary
    const overdueAmount = loans.filter(loan => loan.status === 'DEFAULTED')
      .reduce((sum, loan) => sum + parseFloat(loan.principal || 0), 0).toFixed(2);
    const totalPortfolioValue = loans.reduce((sum, loan) => sum + parseFloat(loan.principal || 0), 0).toFixed(2);
    const overduePercentage = totalPortfolioValue > 0 ? ((overdueAmount / totalPortfolioValue) * 100).toFixed(1) : 0;

    const approvedApplications = applications.filter(app => app.status === 'APPROVED').length;
    const rejectedApplications = applications.filter(app => app.status === 'REJECTED').length;
    const pendingApplications = applications.filter(app => app.status === 'PENDING').length;
    const applicationStatusSegments = [
      { label: 'Approved', value: approvedApplications, color: '#28a745' },
      { label: 'Pending', value: pendingApplications, color: '#ffc107' },
      { label: 'Rejected', value: rejectedApplications, color: '#dc3545' },
    ];
    const applicationStatusTotal = applicationStatusSegments.reduce((sum, segment) => sum + segment.value, 0) || 1;
    const donutCircumference = 2 * Math.PI * 50;

    // Calculate financial forecast
    const projectedSixMonthFlow = (parseFloat(expectedCashFlow) * 6).toFixed(2);
    const activeLoansCount = loans.filter(loan => loan.status === 'ACTIVE').length;
    const completedLoansCount = loans.filter(loan => loan.status === 'COMPLETED').length;

    const filteredAuditLogs = auditLogs.filter((log) => {
      const rawCategory = typeof log.category === 'string' ? log.category.toUpperCase() : '';
      const categoryMatch = auditCategory === 'All'
        ? true
        : auditCategory === 'Relevant'
          ? !['SYSTEM', 'DEBUG'].includes(rawCategory)
          : rawCategory === auditCategory;
      const roleMatch = auditRoleFilter === 'All' || log.role === auditRoleFilter;
      return categoryMatch && roleMatch;
    });

    const renderLoansSection = () => {
      const pendingApps = applications.filter(app => app.status === 'PENDING');
      const approvedApps = applications.filter(app => app.status === 'APPROVED');
      const rejectedApps = applications.filter(app => app.status === 'REJECTED');

      // Determine completed by checking payment progress (same logic used for badge display)
      const completedApps = applications.filter((app) => {
        const principal = parseFloat(app.amount_requested || 0);
        const monthlyRate = 0.01;
        const duration = 12;
        const interest = principal * monthlyRate * duration;
        const totalPayable = principal + interest;
        const amountPaid = parseFloat(applicationPayments[app.id] || 0);
        return totalPayable > 0 && amountPaid >= totalPayable;
      });

      const loanHeaderLabel = loanStatusFilter === 'PENDING'
        ? 'Pending Applications'
        : loanStatusFilter === 'APPROVED'
          ? 'Approved Applications'
          : loanStatusFilter === 'COMPLETED'
            ? 'Completed Applications'
            : loanStatusFilter === 'REJECTED'
              ? 'Rejected Applications'
              : 'Loan Applications';

      const searchQuery = loanSearch.trim().toLowerCase();
      const baseApplications = loanStatusFilter === 'PENDING'
        ? pendingApps
        : loanStatusFilter === 'APPROVED'
          ? approvedApps
          : loanStatusFilter === 'COMPLETED'
            ? completedApps
            : loanStatusFilter === 'REJECTED'
              ? rejectedApps
              : applications;
      const shownApplications = baseApplications.filter((app) => {
        if (!searchQuery) return true;
        const searchable = [
          app.id,
          app.user,
          app.username,
          app.amount_requested,
          app.purpose,
          app.status,
          app.credit_score,
          app.applied_at,
        ].filter(Boolean).join(' ').toString().toLowerCase();
        return searchable.includes(searchQuery);
      });
      const sortedApplications = [...shownApplications].sort((a, b) => new Date(b.applied_at || 0) - new Date(a.applied_at || 0));

      return (
        <Card className="shadow-sm">
          <Card.Header>
            <div className="mb-3">
              <h5 className="mb-1">{loanHeaderLabel}</h5>
              <div className="text-muted">Review pending applications first, then switch to the Other Applications tab for everything else.</div>
            </div>
            <Nav fill variant="tabs" activeKey={loanStatusFilter} onSelect={(selectedKey) => setLoanStatusFilter(selectedKey || 'PENDING')}>
              <Nav.Item>
                <Nav.Link eventKey="PENDING">Pending ({pendingApps.length})</Nav.Link>
              </Nav.Item>
              <Nav.Item>
                <Nav.Link eventKey="APPROVED">Approved ({approvedApps.length})</Nav.Link>
              </Nav.Item>
              <Nav.Item>
                <Nav.Link eventKey="COMPLETED">Completed ({completedApps.length})</Nav.Link>
              </Nav.Item>
              <Nav.Item>
                <Nav.Link eventKey="REJECTED">Rejected ({rejectedApps.length})</Nav.Link>
              </Nav.Item>
            </Nav>
          </Card.Header>
          <Card.Body>
            <Form.Group className="mb-3">
              <Form.Control
                type="search"
                placeholder="Search applications by ID, borrower, amount, purpose, or status"
                value={loanSearch}
                onChange={(e) => setLoanSearch(e.target.value)}
              />
            </Form.Group>
            <Table responsive hover striped className="mb-0 loan-applications-table">
              <thead>
                <tr>
                  <th>Loan ID</th>
                  <th>Borrower</th>
                  <th>Credit Score</th>
                  <th>Risk Level</th>
                  <th>Amount</th>
                  <th>Submitted</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                  {sortedApplications.length === 0 ? (
                  <tr>
                    <td colSpan="8" className="text-center text-muted py-4">
                      No applications found for this status.
                    </td>
                  </tr>
                ) : (
                    sortedApplications.map((app) => {
                    const riskScore = getRiskScore(app);
                    const riskLevel = getRiskLabel(riskScore, app.credit_rating);
                    return (
                      <tr key={app.id} style={{ cursor: 'pointer' }} onClick={() => {
                        const borrower = users.find((user) => user.id === app.member_id);
                        setSelectedApplication(app);
                        setSelectedBorrower(borrower || { username: app.user || 'Unknown', id: app.member_id });
                        setShowBorrowerModal(true);
                      }}>
                        <td>{app.id}</td>
                        <td>{app.user || app.username || 'Unknown'}</td>
                        <td>{app.credit_score || 'TBD'}</td>
                        <td>{riskScore == null ? 'TBD' : `${riskLevel} (${riskScore})`}</td>
                        <td>₱{parseFloat(app.amount_requested || 0).toFixed(2)}</td>
                        <td>{app.applied_at ? new Date(app.applied_at).toLocaleString() : '—'}</td>
                        <td>
                          {(() => {
                            const principal = parseFloat(app.amount_requested || 0);
                            const monthlyRate = 0.01;
                            const duration = 12;
                            const interest = principal * monthlyRate * duration;
                            const totalPayable = principal + interest;
                            const amountPaid = parseFloat(applicationPayments[app.id] || 0);
                            const isFullyPaid = totalPayable > 0 && amountPaid >= totalPayable;
                            const displayStatus = isFullyPaid ? 'COMPLETED' : app.status;
                            const badgeVariant = displayStatus === 'PENDING' ? 'bg-warning text-dark' : displayStatus === 'APPROVED' ? 'bg-success' : displayStatus === 'COMPLETED' ? 'bg-success' : displayStatus === 'REJECTED' ? 'bg-danger' : 'bg-secondary';
                            return (
                              <span className={`badge ${badgeVariant}`}>
                                {displayStatus}
                              </span>
                            );
                          })()}
                        </td>
                        <td>
                          <div className="d-flex gap-2 flex-wrap">
                            <Button
                              size="sm"
                              variant="outline-primary"
                              style={{ borderColor: '#9A56BC', color: '#9A56BC' }}
                              onClick={(e) => {
                                e.stopPropagation();
                                const borrower = users.find((user) => user.id === app.member_id);
                                setSelectedApplication(app);
                                setSelectedBorrower(borrower || { username: app.user || 'Unknown', id: app.member_id });
                                setShowBorrowerModal(true);
                              }}
                            >
                              View
                            </Button>
                            {app.status === 'PENDING' ? (
                              <>
                                <Button size="sm" style={{ backgroundColor: '#9A56BC', borderColor: '#9A56BC' }} onClick={(e) => { e.stopPropagation(); approveLoan(app.id); }}>
                                  Approve
                                </Button>
                                <Button size="sm" variant="outline-danger" onClick={(e) => { e.stopPropagation(); rejectLoan(app.id); }}>
                                  Reject
                                </Button>
                              </>
                            ) : (
                              <span className="text-muted">—</span>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </Table>
          </Card.Body>
        </Card>
      );
    };

    const renderAccountsSection = () => {
      const totalUsers = users.length;
      const activeUsers = users.filter((user) => user.is_active).length;
      const adminCount = users.filter((user) => ['GM', 'BOOKKEEPER', 'TREASURER', 'ADMIN', 'ADMINISTRATOR'].includes((user.role || '').toUpperCase())).length;
      const memberCount = totalUsers - adminCount;

      const normalizeStatus = (user) => (user.verification_status || user.status || (user.is_active ? 'APPROVED' : 'PENDING') || 'Unknown').toString().toUpperCase();
      const pendingUsers = users.filter((user) => ['PENDING', 'PENDING_VERIFICATION', 'AWAITING_APPROVAL'].includes(normalizeStatus(user)));
      const otherUsers = users.filter((user) => !['PENDING', 'PENDING_VERIFICATION', 'AWAITING_APPROVAL'].includes(normalizeStatus(user)));

      const filteredUsers = (accountTab === 'OTHERS' ? otherUsers : pendingUsers).filter((user) => {
        const searchText = accountSearch.toLowerCase();
        const status = normalizeStatus(user);
        const matchesSearch = !searchText || `${user.username || ''} ${user.email || ''} ${user.role || ''}`.toLowerCase().includes(searchText);
        const matchesFilter = accountStatusFilter === 'All'
          || (accountStatusFilter === 'Active' && status === 'APPROVED')
          || (accountStatusFilter === 'Pending' && status === 'PENDING')
          || (accountStatusFilter === 'Admin' && ['GM', 'BOOKKEEPER', 'TREASURER', 'ADMIN', 'ADMINISTRATOR'].includes((user.role || '').toUpperCase()))
          || (accountStatusFilter === 'Member' && !['GM', 'BOOKKEEPER', 'TREASURER', 'ADMIN', 'ADMINISTRATOR'].includes((user.role || '').toUpperCase()));
        return matchesSearch && matchesFilter;
      });
      const sortedUsers = [...filteredUsers].sort((a, b) => new Date(b.created_at || b.date_joined || 0) - new Date(a.created_at || a.date_joined || 0));

      return (
        <>
          <Card className="shadow-sm mb-4 admin-summary-card">
            <Card.Body>
              <Row className="gx-3 gy-3">
                <Col md={3}>
                  <Card className="top-summary-card shadow-sm text-center p-3">
                    <div className="summary-label">Total User</div>
                    <div className="summary-value">{totalUsers}</div>
                    <div className="summary-note">All System Users</div>
                  </Card>
                </Col>
                <Col md={3}>
                  <Card className="top-summary-card shadow-sm text-center p-3">
                    <div className="summary-label">Active User</div>
                    <div className="summary-value">{activeUsers}</div>
                    <div className="summary-note">Currently Active</div>
                  </Card>
                </Col>
                <Col md={3}>
                  <Card className="top-summary-card shadow-sm text-center p-3">
                    <div className="summary-label">Admins</div>
                    <div className="summary-value">{adminCount}</div>
                    <div className="summary-note">Admins Accounts</div>
                  </Card>
                </Col>
                <Col md={3}>
                  <Card className="top-summary-card shadow-sm text-center p-3">
                    <div className="summary-label">Members</div>
                    <div className="summary-value">{memberCount}</div>
                    <div className="summary-note">Regular Members</div>
                  </Card>
                </Col>
              </Row>
            </Card.Body>
          </Card>

          <Card className="shadow-sm">
            <Card.Header className="d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center gap-3">
              <div>
                <h3 className="mb-1">Accounts</h3>
                <div className="text-muted">Manage account applications and account statuses.</div>
              </div>
              <Button size="sm" variant="outline-primary" style={{ borderColor: '#9A56BC', color: '#9A56BC' }} onClick={() => setActiveSection('accounts')}>
                + Add User
              </Button>
            </Card.Header>
            <Card.Body>
              <Nav fill variant="tabs" activeKey={accountTab} onSelect={(selectedKey) => setAccountTab(selectedKey || 'PENDING')} className="mb-3">
                <Nav.Item>
                  <Nav.Link eventKey="PENDING">Pending Applications ({pendingUsers.length})</Nav.Link>
                </Nav.Item>
                <Nav.Item>
                  <Nav.Link eventKey="OTHERS">Other Accounts ({otherUsers.length})</Nav.Link>
                </Nav.Item>
              </Nav>
              <Row className="align-items-center mb-4 gx-3 gy-2 admin-action-bar">
                <Col md={accountTab === 'OTHERS' ? 5 : 9}>
                  <InputGroup className="account-search-input">
                    <Form.Control
                      type="text"
                      placeholder="Search Users"
                      value={accountSearch}
                      onChange={(e) => setAccountSearch(e.target.value)}
                    />
                  </InputGroup>
                </Col>
                {accountTab === 'OTHERS' && (
                  <Col md={4}>
                    <Form.Select value={accountStatusFilter} onChange={(e) => setAccountStatusFilter(e.target.value)}>
                      <option value="All">All Statuses</option>
                      <option value="Active">Active</option>
                      <option value="Pending">Pending</option>
                      <option value="Admin">Admin</option>
                      <option value="Member">Member</option>
                    </Form.Select>
                  </Col>
                )}
              </Row>

              <Table responsive hover striped className="mb-0 admin-accounts-table">
                <thead>
                  <tr>
                    <th>User ID</th>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Status</th>
                    <th>Role</th>
                    <th>Last Login</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {sortedUsers.length === 0 ? (
                    <tr>
                      <td colSpan="7" className="text-center text-muted py-4">
                        No users found.
                      </td>
                    </tr>
                  ) : (
                    sortedUsers.map((user) => {
                      const status = (user.verification_status || user.status || (user.is_active ? 'APPROVED' : 'PENDING') || 'Unknown').toString().toUpperCase();
                      const isPending = ['PENDING', 'PENDING_VERIFICATION', 'AWAITING_APPROVAL'].includes(status);
                      return (
                        <tr key={user.id}>
                          <td>{user.id}</td>
                          <td>{user.username || 'Unknown'}</td>
                          <td>{user.email || '—'}</td>
                          <td>
                            <span className={`badge rounded-pill status-badge ${status === 'PENDING' ? 'bg-warning text-dark' : status === 'APPROVED' || status === 'VERIFIED' ? 'bg-success' : 'bg-secondary'}`}>
                              {status}
                            </span>
                          </td>
                          <td>{user.role || 'Member'}</td>
                          <td>{user.last_login ? new Date(user.last_login).toLocaleDateString() : '—'}</td>
                          <td>
                            <div className="d-flex gap-2 flex-wrap">
                              <Button
                                size="sm"
                                variant="outline-primary"
                                style={{ borderColor: '#9A56BC', color: '#9A56BC' }}
                                onClick={() => {
                                  setSelectedBorrower(user);
                                  setShowBorrowerModal(true);
                                }}
                              >
                                Profile
                              </Button>
                              {isPending ? (
                                <Button size="sm" style={{ backgroundColor: '#9A56BC', borderColor: '#9A56BC' }} onClick={() => approveUser(user.id)}>
                                  Approve
                                </Button>
                              ) : (
                                <span className="text-muted">—</span>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </Table>
            </Card.Body>
          </Card>

          <div className="d-flex justify-content-between align-items-center mt-3">
            <div className="text-muted">Showing 1 to {filteredUsers.length} of {totalUsers} users</div>
            <div>
              <Button size="sm" variant="outline-secondary" style={{ borderColor: '#dee2e6' }}>1</Button>
              <Button size="sm" variant="outline-secondary" style={{ borderColor: '#dee2e6' }}>2</Button>
              <Button size="sm" variant="outline-secondary" style={{ borderColor: '#dee2e6' }}>3</Button>
            </div>
          </div>
        </>
      );
    };

    const renderSystemLogsSection = () => (
      <Card className="shadow-sm">
        <Card.Header>System Logs</Card.Header>
        <Card.Body>
          <Row className="mb-3 gx-3 gy-2">
            <Col md={6} lg={4}>
              <Form.Group>
                <Form.Label>Category</Form.Label>
                <Form.Select value={auditCategory} onChange={(e) => setAuditCategory(e.target.value)}>
                  <option>All</option>
                  <option>Relevant</option>
                  <option>LOGIN</option>
                  <option>LOGOUT</option>
                  <option>LOAN</option>
                  <option>PROFILE</option>
                  <option>SYSTEM</option>
                </Form.Select>
              </Form.Group>
            </Col>
            <Col md={6} lg={4}>
              <Form.Group>
                <Form.Label>Role Filter</Form.Label>
                <Form.Select value={auditRoleFilter} onChange={(e) => setAuditRoleFilter(e.target.value)}>
                  <option>All</option>
                  <option>GM</option>
                  <option>BOOKKEEPER</option>
                  <option>TREASURER</option>
                  <option>MEMBER</option>
                </Form.Select>
              </Form.Group>
            </Col>
          </Row>
          <ListGroup variant="flush">
            {filteredAuditLogs.length === 0 && <ListGroup.Item>No logs found for the selected filters.</ListGroup.Item>}
            {filteredAuditLogs.map((entry) => (
              <ListGroup.Item key={entry.id}>
                <div className="d-flex justify-content-between align-items-start flex-wrap">
                  <div>
                    <div><strong>{entry.action}</strong> — {entry.category || entry.type}</div>
                    <div className="small text-muted">{entry.description || entry.details || 'No details available'}</div>
                    <div className="small text-muted">Role: {entry.role || 'Unknown'} · User: {entry.user || entry.username || 'N/A'}</div>
                  </div>
                  <div className="text-end small text-muted">{new Date(entry.timestamp).toLocaleString()}</div>
                </div>
              </ListGroup.Item>
            ))}
          </ListGroup>
        </Card.Body>
      </Card>
    );

    const renderSectionContent = () => {
      switch (gmSection) {
        case 'loans':
          return renderLoansSection();
        case 'accounts':
          return renderAccountsSection();
        case 'system_logs':
          return renderSystemLogsSection();
        case 'profile':
          return renderProfileSection();
        case 'reports': {
          const loanReportCount = applications.length || 12;
          const approvalReportCount = applications.filter((app) => app.status === 'APPROVED').length || 10;
          const userActivityReportCount = auditLogs.filter((log) => {
            const category = log.category && log.category.toUpperCase();
            return category && (category.includes('LOGIN') || category.includes('PROFILE'));
          }).length || 3;
          const systemReportCount = auditLogs.filter((log) => log.category && log.category.toUpperCase().includes('SYSTEM')).length || 9;
          const recentReports = [
            { id: 1, name: 'Loan Application Report', type: 'Loan', generatedBy: 'GM (Admin)', date: '5/5/2026 10:30 AM', format: 'PDF' },
            { id: 2, name: 'Approval Summary Report', type: 'Approval', generatedBy: 'GM (Admin)', date: '5/5/2026 10:30 AM', format: 'Excel' },
            { id: 3, name: 'User Activity Report', type: 'User Activity', generatedBy: 'GM (Admin)', date: '5/5/2026 10:30 AM', format: 'PDF' },
            { id: 4, name: 'System Activity Report', type: 'System', generatedBy: 'Juan Dela Cruz (Admin)', date: '5/5/2026 10:30 AM', format: 'Excel' },
            { id: 5, name: 'Overdue Loans Report', type: 'Loan', generatedBy: 'GM (Admin)', date: '5/5/2026 10:30 AM', format: 'PDF' },
          ];

          const filteredReports = recentReports.filter((report) => {
            if (!reportStartDate && !reportEndDate) return true;
            const reportDate = new Date(report.date);
            const start = reportStartDate ? new Date(reportStartDate) : null;
            const end = reportEndDate ? new Date(reportEndDate) : null;
            if (start && reportDate < start) return false;
            if (end && reportDate > end) return false;
            return true;
          });

          const filteredLoanApplications = selectedReport?.type === 'Loan' ? getFilteredLoanApplications() : [];
          const loanSummary = selectedReport?.type === 'Loan' ? getLoanReportSummary() : null;
          const reportPreviewItems = selectedReport ? (() => {
            const periodLabel = reportStartDate || reportEndDate ? `${reportStartDate || 'Start'} – ${reportEndDate || 'End'}` : 'All dates';
            if (selectedReport.type === 'Loan') {
              return [
                { label: 'Preview Period', value: periodLabel },
                { label: 'Loan Count', value: loanSummary?.count ?? 0 },
                { label: 'Total Volume', value: loanSummary?.totalVolume ?? '₱0.00' },
                { label: 'Average Amount', value: loanSummary?.averageAmount ?? '₱0.00' },
              ];
            }
            if (selectedReport.type === 'Approval') {
              return [
                { label: 'Preview Period', value: periodLabel },
                { label: 'Approvals', value: '18' },
                { label: 'Pending', value: '5' },
                { label: 'Approval Rate', value: '78%' },
              ];
            }
            if (selectedReport.type === 'User Activity') {
              return [
                { label: 'Preview Period', value: periodLabel },
                { label: 'Active Users', value: '84' },
                { label: 'Login Events', value: '320' },
                { label: 'New Registrations', value: '12' },
              ];
            }
            return [
              { label: 'Preview Period', value: periodLabel },
              { label: 'Entries', value: '42' },
              { label: 'Notes', value: 'Latest system activity included.' },
            ];
          })() : [];

          return (
            <>
              <Card className="shadow-sm mb-4 admin-report-summary-card">
                <Card.Body>
                  <Row className="gx-3 gy-3">
                    <Col md={3}>
                      <Card className="report-stat-card shadow-sm text-center p-3">
                        <div className="report-stat-title">Loan Reports</div>
                        <div className="report-stat-value">{loanReportCount}</div>
                        <div className="report-stat-note">Reports Generated</div>
                      </Card>
                    </Col>
                    <Col md={3}>
                      <Card className="report-stat-card shadow-sm text-center p-3">
                        <div className="report-stat-title">Approval Reports</div>
                        <div className="report-stat-value">{approvalReportCount}</div>
                        <div className="report-stat-note">Reports Generated</div>
                      </Card>
                    </Col>
                    <Col md={3}>
                      <Card className="report-stat-card shadow-sm text-center p-3">
                        <div className="report-stat-title">User Activity Reports</div>
                        <div className="report-stat-value">{userActivityReportCount}</div>
                        <div className="report-stat-note">Reports Generated</div>
                      </Card>
                    </Col>
                    <Col md={3}>
                      <Card className="report-stat-card shadow-sm text-center p-3">
                        <div className="report-stat-title">System Reports</div>
                        <div className="report-stat-value">{systemReportCount}</div>
                        <div className="report-stat-note">Reports Generated</div>
                      </Card>
                    </Col>
                  </Row>
                </Card.Body>
              </Card>

              <Card className="shadow-sm">
                <Card.Header>
                  <div className="d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center">
                    <div>
                      <h5 className="mb-1">Recent Reports</h5>
                      <div className="text-muted">View and download recently generated reports.</div>
                    </div>
                  </div>
                </Card.Header>
                <Card.Body>
                  <Row className="align-items-center mb-3">
                    <Col md={4} className="mb-2">
                      <Form.Group controlId="reportStartDate">
                        <Form.Label className="small text-muted mb-1">Start Date</Form.Label>
                        <Form.Control
                          type="date"
                          value={reportStartDate}
                          onChange={(e) => setReportStartDate(e.target.value)}
                        />
                      </Form.Group>
                    </Col>
                    <Col md={4} className="mb-2">
                      <Form.Group controlId="reportEndDate">
                        <Form.Label className="small text-muted mb-1">End Date</Form.Label>
                        <Form.Control
                          type="date"
                          value={reportEndDate}
                          onChange={(e) => setReportEndDate(e.target.value)}
                        />
                      </Form.Group>
                    </Col>
                    <Col md={4} className="mb-2 d-flex align-items-end justify-content-md-end">
                      <Button
                        variant="outline-secondary"
                        onClick={() => {
                          setReportStartDate('');
                          setReportEndDate('');
                        }}
                      >
                        Clear Filters
                      </Button>
                    </Col>
                  </Row>

                  <Table responsive hover striped className="mb-0 admin-accounts-table">
                    <thead>
                      <tr>
                        <th>Report Name</th>
                        <th>Type</th>
                        <th>Generated By</th>
                        <th>Date Generated</th>
                        <th>Format</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredReports.length === 0 ? (
                        <tr>
                          <td colSpan="6" className="text-center text-muted py-4">
                            No reports match the selected date range.
                          </td>
                        </tr>
                      ) : filteredReports.map((report) => (
                          <tr key={report.id} style={{ cursor: 'pointer' }} onClick={() => { setSelectedReport(report); setShowReportModal(true); }}>
                            <td>{report.name}</td>
                            <td>{report.type}</td>
                            <td>{report.generatedBy}</td>
                            <td>{report.date}</td>
                            <td>{report.format}</td>
                            <td>
                              <Button
                                size="sm"
                                variant="outline-primary"
                                style={{ borderColor: '#9A56BC', color: '#9A56BC' }}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelectedReport(report);
                                  setShowReportModal(true);
                                }}
                              >
                                Download
                              </Button>
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </Table>
                </Card.Body>
              </Card>
              <div className="d-flex justify-content-between align-items-center mt-3">
                <div className="text-muted">Showing 1 to {filteredReports.length} of {recentReports.length} reports</div>
                <div>
                  <Button size="sm" variant="outline-secondary" style={{ borderColor: '#dee2e6' }}>1</Button>
                  <Button size="sm" variant="outline-secondary" style={{ borderColor: '#dee2e6' }}>2</Button>
                  <Button size="sm" variant="outline-secondary" style={{ borderColor: '#dee2e6' }}>3</Button>
                </div>
              </div>

              <Modal show={showReportModal} onHide={() => { setShowReportModal(false); setSelectedReport(null); }} centered>
                <Modal.Header closeButton>
                  <Modal.Title>Report Preview</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                  {selectedReport ? (
                    <>
                      <div>
                        <h5 className="mb-3">{selectedReport.name}</h5>
                        <Row className="mb-3">
                          <Col sm={6} className="mb-2">
                            <div className="text-muted">Type</div>
                            <div>{selectedReport.type}</div>
                          </Col>
                          <Col sm={6} className="mb-2">
                            <div className="text-muted">Format</div>
                            <div>{selectedReport.format}</div>
                          </Col>
                          <Col sm={6} className="mb-2">
                            <div className="text-muted">Generated By</div>
                            <div>{selectedReport.generatedBy}</div>
                          </Col>
                          <Col sm={6} className="mb-2">
                            <div className="text-muted">Date Generated</div>
                            <div>{selectedReport.date}</div>
                          </Col>
                        </Row>
                      </div>
                      <div className="border rounded p-3 bg-light mb-3">
                        <p className="mb-2"><strong>Report Preview</strong></p>
                        <p className="mb-0">Below are the selected report details and the expected output for the current date range. Adjust filters if you want a different preview before downloading.</p>
                      </div>
                      <Row className="gx-2 gy-2 mb-3">
                        {reportPreviewItems.map((item) => (
                          <Col xs={12} md={6} key={item.label}>
                            <div className="border rounded p-2 bg-white">
                              <div className="text-muted small">{item.label}</div>
                              <div>{item.value}</div>
                            </div>
                          </Col>
                        ))}
                      </Row>
                      {selectedReport.type === 'Loan' && (
                        <>
                          <div className="fw-semibold mb-2">Loan Applications</div>
                          <Table responsive hover size="sm" className="mb-3">
                            <thead>
                              <tr>
                                <th>ID</th>
                                <th>Borrower</th>
                                <th>Amount</th>
                                <th>Credit Score</th>
                                <th>Risk Level</th>
                                <th>Status</th>
                                <th>Submitted</th>
                                <th>Purpose</th>
                              </tr>
                            </thead>
                            <tbody>
                              {filteredLoanApplications.length === 0 ? (
                                <tr>
                                  <td colSpan="8" className="text-center text-muted py-3">
                                    No loan applications found for the selected date range.
                                  </td>
                                </tr>
                              ) : filteredLoanApplications.map((app) => {
                                const riskScore = getRiskScore(app);
                                const riskLabel = getRiskLabel(riskScore, app.credit_rating);
                                return (
                                  <tr key={app.id || `${app.user}-${app.applied_at}`}>
                                    <td>{app.id || 'N/A'}</td>
                                    <td>{app.user || app.username || 'Unknown'}</td>
                                    <td>₱{parseFloat(app.amount_requested || 0).toFixed(2)}</td>
                                    <td>{app.credit_score || 'N/A'}</td>
                                    <td>{riskLabel}</td>
                                    <td>{app.status || 'N/A'}</td>
                                    <td>{app.applied_at ? new Date(app.applied_at).toLocaleString() : 'N/A'}</td>
                                    <td>{app.purpose || 'N/A'}</td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </Table>
                        </>
                      )}
                    </>
                  ) : (
                    <div className="text-muted">No report selected.</div>
                  )}
                </Modal.Body>
                <Modal.Footer>
                  <Button variant="secondary" onClick={() => { setShowReportModal(false); setSelectedReport(null); }}>
                    Close
                  </Button>
                  <Button
                    variant="primary"
                    style={{ backgroundColor: '#9A56BC', borderColor: '#9A56BC' }}
                    disabled={!selectedReport}
                    onClick={() => {
                      if (!selectedReport) return;
                      const rows = getReportCsvRows(selectedReport);
                      const csvContent = formatCsv(rows);
                      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
                      const url = URL.createObjectURL(blob);
                      const link = document.createElement('a');
                      const safeName = selectedReport.name.replace(/\s+/g, '_').replace(/[^a-zA-Z0-9_-]/g, '').toLowerCase();
                      const fileName = `${safeName}_${reportStartDate || 'all'}_${reportEndDate || 'all'}.csv`;
                      link.href = url;
                      link.setAttribute('download', fileName);
                      document.body.appendChild(link);
                      link.click();
                      document.body.removeChild(link);
                      URL.revokeObjectURL(url);
                    }}
                  >
                    Download Report
                  </Button>
                </Modal.Footer>
              </Modal>
            </>
          );
        }
        case 'analytics': {
          // Calculate analytics metrics
          const totalLoanAmount = loans.reduce((sum, loan) => sum + parseFloat(loan.principal || 0), 0);
          const totalPayableAmount = loans.reduce((sum, loan) => sum + parseFloat(loan.total_payable || 0), 0);
          const activeLoanCount = loans.filter(loan => loan.status === 'ACTIVE').length;
          const isCompletedLoan = (loan) => loan.status === 'COMPLETED' || parseFloat(loan.remaining_balance || 0) <= 0;
          const completedLoanCount = loans.filter(isCompletedLoan).length;
          const defaultedLoanCount = loans.filter(loan => loan.status === 'DEFAULTED').length;
          const pendingLoanCount = applications.filter(app => app.status === 'PENDING').length;
          
          const monthlyCollectionRate = expectedCashFlow;
          const averageLoanAmount = loans.length > 0 ? (totalLoanAmount / loans.length).toFixed(2) : 0;
          const portfolioHealthScore = Math.max(0, Math.min(100, (activeLoanCount / Math.max(1, loans.length)) * 100)).toFixed(1);
          const delinquencyRate = loans.length > 0 ? ((defaultedLoanCount / loans.length) * 100).toFixed(2) : 0;
          const completedLoans = loans.filter(isCompletedLoan);
          const completedLoanProfit = completedLoans.reduce((sum, loan) => {
            const principal = parseFloat(loan.principal || 0);
            const totalPayable = parseFloat(loan.total_payable || 0);
            return sum + Math.max(0, totalPayable - principal);
          }, 0).toFixed(2);
          
          // Predict 6-month cash flow
          const projectedCashFlow = (monthlyCollectionRate * 6).toFixed(2);
          const projectedDefaultRate = (delinquencyRate * 1.1).toFixed(2); // Assume 10% increase in defaults
          const formatMoney = (value) => `₱${parseFloat(value || 0).toFixed(2)}`;
          const monthStart = new Date();
          monthStart.setDate(1);
          monthStart.setHours(0, 0, 0, 0);
          const nextMonth = new Date(monthStart);
          nextMonth.setMonth(nextMonth.getMonth() + 1);
          const grossProfit = analyticsSummary?.total_interest_revenue != null
            ? parseFloat(analyticsSummary.total_interest_revenue).toFixed(2)
            : completedLoanProfit;
          const completedLoanRows = completedLoans.map((loan) => ({
            id: loan.id,
            borrower: loan.user || loan.username || loan.application?.user || 'Unknown',
            principal: formatMoney(loan.principal),
            total_payable: formatMoney(loan.total_payable),
            profit: formatMoney(Math.max(0, parseFloat(loan.total_payable || 0) - parseFloat(loan.principal || 0))),
            completed_at: loan.disbursed_at ? new Date(loan.disbursed_at).toLocaleDateString() : 'N/A',
          }));
          
          const highRiskBorrowers = applications.filter(app => getRiskBand(getRiskScore(app), app.credit_rating) === 'HIGH').length;
          const mediumRiskBorrowers = applications.filter(app => getRiskBand(getRiskScore(app), app.credit_rating) === 'MEDIUM').length;
          const lowRiskBorrowers = applications.filter(app => getRiskBand(getRiskScore(app), app.credit_rating) === 'LOW').length;
          const totalLoanStatus = Math.max(1, activeLoanCount + completedLoanCount + defaultedLoanCount + pendingLoanCount);
          const loanStatusBreakdown = [
            { label: 'Active', value: activeLoanCount, color: '#28a745' },
            { label: 'Completed', value: completedLoanCount, color: '#0dcaf0' },
            { label: 'Defaulted', value: defaultedLoanCount, color: '#dc3545' },
            { label: 'Pending', value: pendingLoanCount, color: '#ffc107' },
          ];
          const totalRiskApplications = Math.max(1, lowRiskBorrowers + mediumRiskBorrowers + highRiskBorrowers + noRiskDataLoans);
          const riskSegments = [
            { label: 'Low Risk', value: lowRiskBorrowers, color: '#28a745' },
            { label: 'Medium Risk', value: mediumRiskBorrowers, color: '#ffc107' },
            { label: 'High Risk', value: highRiskBorrowers, color: '#dc3545' },
            { label: 'Unscored', value: noRiskDataLoans, color: '#6c757d' },
          ];
          const donutCircumference = 2 * Math.PI * 45;
          let donutOffset = 0;
          const riskDonutCircles = riskSegments.map((segment) => {
            const dash = (segment.value / totalRiskApplications) * donutCircumference;
            const circle = {
              ...segment,
              dash,
              offset: donutOffset,
            };
            donutOffset += dash;
            return circle;
          });

          const activeLoanRows = loans.filter(loan => loan.status === 'ACTIVE').map((loan) => ({
            id: loan.id,
            borrower: loan.user || loan.username || 'Unknown',
            amount: formatMoney(loan.principal),
            monthly_due: formatMoney(loan.monthly_due),
            status: loan.status,
          }));

          const defaultedLoanRows = loans.filter(loan => loan.status === 'DEFAULTED').map((loan) => ({
            id: loan.id,
            borrower: loan.user || loan.username || 'Unknown',
            amount: formatMoney(loan.principal),
            status: loan.status,
            disbursed_at: loan.disbursed_at ? new Date(loan.disbursed_at).toLocaleDateString() : 'N/A',
          }));

          const monthlyFlowRows = loans.filter(loan => loan.status === 'ACTIVE').map((loan) => ({
            id: loan.id,
            borrower: loan.user || loan.username || 'Unknown',
            monthly_due: formatMoney(loan.monthly_due),
            remaining_balance: formatMoney(loan.remaining_balance),
          }));


          const averageLoanRows = loans.map((loan) => ({
            id: loan.id,
            borrower: loan.user || loan.username || 'Unknown',
            amount: formatMoney(loan.principal),
            status: loan.status,
          }));

          const riskRows = applications.map((app) => {
            const score = getRiskScore(app);
            const riskLabel = getRiskLabel(score, app.credit_rating);
            return {
              id: app.id,
              borrower: app.user || app.username || 'Unknown',
              score: score == null ? 'N/A' : score,
              risk: riskLabel,
              status: app.status,
            };
          });

          return (
            <>
              <h4 className="mb-4">Financial Analytics Dashboard</h4>
              
              {/* Key Metrics Section */}
              <Row className="g-3 mb-4">
                <Col md={3}>
                  <Card className="analytics-metric-card shadow-sm analytics-card-clickable" onClick={() => openAnalyticsDetail({
                    title: 'Portfolio Health Score',
                    value: `${portfolioHealthScore}%`,
                    description: 'Measures how healthy the portfolio is based on active loans versus total loan exposure.',
                    items: [
                      { label: 'Active loans', value: activeLoanCount },
                      { label: 'Total loans', value: loans.length },
                    ],
                    columns: [
                      { label: 'Loan ID', key: 'id' },
                      { label: 'Borrower', key: 'borrower' },
                      { label: 'Principal', key: 'amount' },
                      { label: 'Monthly Due', key: 'monthly_due' },
                      { label: 'Status', key: 'status' },
                    ],
                    rows: activeLoanRows,
                  })}>
                    <Card.Body className="text-center">
                      <div className="analytics-label">Portfolio Health Score</div>
                      <div className="analytics-value" style={{ color: portfolioHealthScore >= 80 ? '#28a745' : portfolioHealthScore >= 60 ? '#ffc107' : '#dc3545' }}>
                        {portfolioHealthScore}%
                      </div>
                      <div className="analytics-note">{activeLoanCount} active loans</div>
                    </Card.Body>
                  </Card>
                </Col>
                <Col md={3}>
                  <Card className="analytics-metric-card shadow-sm analytics-card-clickable" onClick={() => openAnalyticsDetail({
                    title: 'Delinquency Rate',
                    value: `${delinquencyRate}%`,
                    description: 'Shows the share of loans currently defaulted compared to total loan volume.',
                    items: [
                      { label: 'Defaulted loans', value: defaultedLoanCount },
                      { label: 'Total loans', value: loans.length },
                    ],
                    columns: [
                      { label: 'Loan ID', key: 'id' },
                      { label: 'Borrower', key: 'borrower' },
                      { label: 'Principal', key: 'amount' },
                      { label: 'Status', key: 'status' },
                      { label: 'Disbursed', key: 'disbursed_at' },
                    ],
                    rows: defaultedLoanRows,
                  })}>
                    <Card.Body className="text-center">
                      <div className="analytics-label">Delinquency Rate</div>
                      <div className="analytics-value" style={{ color: delinquencyRate <= 5 ? '#28a745' : delinquencyRate <= 15 ? '#ffc107' : '#dc3545' }}>
                        {delinquencyRate}%
                      </div>
                      <div className="analytics-note">{defaultedLoanCount} defaulted</div>
                    </Card.Body>
                  </Card>
                </Col>
                <Col md={3}>
                  <Card className="analytics-metric-card shadow-sm analytics-card-clickable" onClick={() => openAnalyticsDetail({
                    title: 'Monthly Cash Flow',
                    value: `₱${monthlyCollectionRate}`,
                    description: 'Estimated monthly collections across active loans and payment schedules.',
                    items: [
                      { label: 'Expected cash flow', value: `₱${monthlyCollectionRate}` },
                      { label: 'Projected 6-month', value: `₱${projectedCashFlow}` },
                    ],
                    columns: [
                      { label: 'Loan ID', key: 'id' },
                      { label: 'Borrower', key: 'borrower' },
                      { label: 'Monthly Due', key: 'monthly_due' },
                      { label: 'Remaining', key: 'remaining_balance' },
                    ],
                    rows: monthlyFlowRows,
                  })}>
                    <Card.Body className="text-center">
                      <div className="analytics-label">Monthly Cash Flow</div>
                      <div className="analytics-value">₱{monthlyCollectionRate}</div>
                      <div className="analytics-note">Expected collections</div>
                    </Card.Body>
                  </Card>
                </Col>
                <Col md={3}>
                  <Card className="analytics-metric-card shadow-sm analytics-card-clickable" onClick={() => openAnalyticsDetail({
                    title: 'Gross Profit',
                    value: `₱${grossProfit}`,
                    description: 'Total realized profit from completed loans, calculated from the interest earned on paid-off loans.',
                    items: [
                      { label: 'Completed loans', value: completedLoanCount },
                      { label: 'Realized profit', value: `₱${grossProfit}` },
                    ],
                    columns: [
                      { label: 'Loan ID', key: 'id' },
                      { label: 'Borrower', key: 'borrower' },
                      { label: 'Principal', key: 'principal' },
                      { label: 'Total Payable', key: 'total_payable' },
                      { label: 'Profit', key: 'profit' },
                      { label: 'Completed', key: 'completed_at' },
                    ],
                    rows: completedLoanRows,
                  })}>
                    <Card.Body className="text-center">
                      <div className="analytics-label">Gross Profit</div>
                      <div className="analytics-value">₱{grossProfit}</div>
                      <div className="analytics-note">Profit from completed loans</div>
                    </Card.Body>
                  </Card>
                </Col>
                <Col md={3}>
                  <Card className="analytics-metric-card shadow-sm analytics-card-clickable" onClick={() => openAnalyticsDetail({
                    title: 'Avg. Loan Size',
                    value: `₱${averageLoanAmount}`,
                    description: 'The average principal amount per loan across the portfolio.',
                    items: [
                      { label: 'Total loans', value: loans.length },
                      { label: 'Principal total', value: `₱${totalLoanAmount.toFixed(2)}` },
                    ],
                    columns: [
                      { label: 'Loan ID', key: 'id' },
                      { label: 'Borrower', key: 'borrower' },
                      { label: 'Amount', key: 'amount' },
                      { label: 'Status', key: 'status' },
                    ],
                    rows: averageLoanRows,
                  })}>
                    <Card.Body className="text-center">
                      <div className="analytics-label">Avg. Loan Size</div>
                      <div className="analytics-value">₱{averageLoanAmount}</div>
                      <div className="analytics-note">Portfolio average</div>
                    </Card.Body>
                  </Card>
                </Col>
              </Row>

              {/* Loan Health Scores Section */}
              <Row className="g-3 mb-4">
                <Col md={6}>
                  <Card className="shadow-sm">
                    <Card.Header><strong>Loan Health Scores</strong></Card.Header>
                    <Card.Body>
                      <div className="mb-4">
                        <div className="d-flex justify-content-between mb-2">
                          <span>Active Loans</span>
                          <span className="badge bg-success">{activeLoanCount}</span>
                        </div>
                        <div className="progress" style={{ height: '8px' }}>
                          <div className="progress-bar bg-success" style={{ width: `${(activeLoanCount / Math.max(1, loans.length)) * 100}%` }}></div>
                        </div>
                      </div>
                      <div className="mb-4">
                        <div className="d-flex justify-content-between mb-2">
                          <span>Completed Loans</span>
                          <span className="badge bg-info">{completedLoanCount}</span>
                        </div>
                        <div className="progress" style={{ height: '8px' }}>
                          <div className="progress-bar bg-info" style={{ width: `${(completedLoanCount / Math.max(1, loans.length)) * 100}%` }}></div>
                        </div>
                      </div>
                      <div className="mb-4">
                        <div className="d-flex justify-content-between mb-2">
                          <span>Defaulted Loans</span>
                          <span className="badge bg-danger">{defaultedLoanCount}</span>
                        </div>
                        <div className="progress" style={{ height: '8px' }}>
                          <div className="progress-bar bg-danger" style={{ width: `${(defaultedLoanCount / Math.max(1, loans.length)) * 100}%` }}></div>
                        </div>
                      </div>
                      <div className="mb-2">
                        <div className="d-flex justify-content-between mb-2">
                          <span>Pending Applications</span>
                          <span className="badge bg-warning">{pendingLoanCount}</span>
                        </div>
                        <div className="progress" style={{ height: '8px' }}>
                          <div className="progress-bar bg-warning" style={{ width: `${(pendingLoanCount / Math.max(1, applications.length)) * 100}%` }}></div>
                        </div>
                      </div>
                    </Card.Body>
                  </Card>
                </Col>

                {/* Borrower Risk Distribution */}
                <Col md={6}>
                  <Card className="shadow-sm">
                    <Card.Header><strong>Borrower Risk Distribution</strong></Card.Header>
                    <Card.Body>
                      <div className="mb-4">
                        <div className="d-flex justify-content-between mb-2">
                          <span>Low Risk</span>
                          <span className="badge" style={{ backgroundColor: '#28a745' }}>{lowRiskBorrowers}</span>
                        </div>
                        <div className="progress" style={{ height: '8px' }}>
                          <div className="progress-bar" style={{ backgroundColor: '#28a745', width: `${(lowRiskBorrowers / Math.max(1, applications.length)) * 100}%` }}></div>
                        </div>
                      </div>
                      <div className="mb-4">
                        <div className="d-flex justify-content-between mb-2">
                          <span>Medium Risk</span>
                          <span className="badge" style={{ backgroundColor: '#ffc107' }}>{mediumRiskBorrowers}</span>
                        </div>
                        <div className="progress" style={{ height: '8px' }}>
                          <div className="progress-bar" style={{ backgroundColor: '#ffc107', width: `${(mediumRiskBorrowers / Math.max(1, applications.length)) * 100}%` }}></div>
                        </div>
                      </div>
                      <div className="mb-2">
                        <div className="d-flex justify-content-between mb-2">
                          <span>High Risk</span>
                          <span className="badge" style={{ backgroundColor: '#dc3545' }}>{highRiskBorrowers}</span>
                        </div>
                        <div className="progress" style={{ height: '8px' }}>
                          <div className="progress-bar" style={{ backgroundColor: '#dc3545', width: `${(highRiskBorrowers / Math.max(1, applications.length)) * 100}%` }}></div>
                        </div>
                      </div>
                    </Card.Body>
                  </Card>
                </Col>
              </Row>

              {/* Status and Risk Visualizations */}
              <Row className="g-3 mb-4">
                <Col lg={6}>
                  <Card className="shadow-sm analytics-chart-card analytics-card-clickable" onClick={() => openAnalyticsDetail({
                    title: 'Loan Status Breakdown',
                    value: `${applications.length} tracked items`,
                    description: 'Breakdown of loans across active, completed, defaulted and pending status.',
                    items: loanStatusBreakdown.map((segment) => ({
                      label: segment.label,
                      value: segment.value,
                      detail: `${((segment.value / totalLoanStatus) * 100).toFixed(1)}% of portfolio`,
                    })),
                    columns: [
                      { label: 'Loan ID', key: 'id' },
                      { label: 'Borrower', key: 'borrower' },
                      { label: 'Status', key: 'status' },
                      { label: 'Amount', key: 'amount' },
                    ],
                    rows: averageLoanRows,
                  })}>
                    <Card.Header><strong>Loan Status Breakdown</strong></Card.Header>
                    <Card.Body>
                      {loanStatusBreakdown.map((segment) => (
                        <div key={segment.label} className="mb-3">
                          <div className="d-flex justify-content-between align-items-center mb-2">
                            <span>{segment.label}</span>
                            <span className="fw-semibold">{segment.value}</span>
                          </div>
                          <div className="chart-bar-bg">
                            <div
                              className="chart-bar-fill"
                              style={{
                                width: `${(segment.value / totalLoanStatus) * 100}%`,
                                backgroundColor: segment.color,
                              }}
                            />
                          </div>
                        </div>
                      ))}
                    </Card.Body>
                  </Card>
                </Col>
                <Col lg={6}>
                  <Card className="shadow-sm analytics-chart-card analytics-card-clickable" onClick={() => openAnalyticsDetail({
                    title: 'Borrower Risk Distribution',
                    value: `${applications.length} applicants`,
                    description: 'Risk profile distribution for borrower applications across low, medium, and high risk segments.',
                    items: riskSegments.map((segment) => ({
                      label: segment.label,
                      value: segment.value,
                      detail: `${((segment.value / totalRiskApplications) * 100).toFixed(1)}%`,
                    })),
                    columns: [
                      { label: 'Application ID', key: 'id' },
                      { label: 'Borrower', key: 'borrower' },
                      { label: 'Credit Score', key: 'score' },
                      { label: 'Risk Group', key: 'risk' },
                      { label: 'Status', key: 'status' },
                    ],
                    rows: riskRows,
                  })}>
                    <Card.Header><strong>Borrower Risk Donut</strong></Card.Header>
                    <Card.Body>
                      <div className="d-flex flex-column align-items-center">
                        <div className="donut-wrapper" style={{ width: '180px', height: '180px' }}>
                          <svg className="donut-svg" viewBox="0 0 120 120">
                            <circle cx="60" cy="60" r="45" fill="transparent" stroke="#e9ecef" strokeWidth="16" />
                            {riskDonutCircles.map((segment) => (
                              <circle
                                key={segment.label}
                                cx="60"
                                cy="60"
                                r="45"
                                fill="transparent"
                                stroke={segment.color}
                                strokeWidth="16"
                                strokeDasharray={`${segment.dash} ${donutCircumference}`}
                                strokeDashoffset={-segment.offset}
                                transform="rotate(-90 60 60)"
                                strokeLinecap="round"
                              />
                            ))}
                          </svg>
                          <div className="donut-center">
                            <div className="donut-center-value">{applications.length}</div>
                            <div className="donut-center-label">Total Apps</div>
                          </div>
                        </div>
                        <div className="w-100 donut-legend">
                          {riskSegments.map((segment) => (
                            <div key={segment.label} className="donut-legend-item d-flex align-items-center justify-content-between">
                              <span>
                                <span className="donut-legend-key me-2" style={{ backgroundColor: segment.color }} />
                                {segment.label}
                              </span>
                              <span>{segment.value}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </Card.Body>
                  </Card>
                </Col>
              </Row>

              {/* Financial Analytics & Projections */}
              <Row className="g-3 mb-4">
                <Col md={6}>
                  <Card className="shadow-sm">
                    <Card.Header><strong>Financial Summary</strong></Card.Header>
                    <Card.Body>
                      <ListGroup variant="flush">
                        <ListGroup.Item className="d-flex justify-content-between">
                          <span>Total Principal Loaned</span>
                          <strong>₱{totalLoanAmount.toFixed(2)}</strong>
                        </ListGroup.Item>
                        <ListGroup.Item className="d-flex justify-content-between">
                          <span>Total Payable Amount</span>
                          <strong>₱{totalPayableAmount.toFixed(2)}</strong>
                        </ListGroup.Item>
                        <ListGroup.Item className="d-flex justify-content-between">
                          <span>Expected Interest Income</span>
                          <strong>₱{(totalPayableAmount - totalLoanAmount).toFixed(2)}</strong>
                        </ListGroup.Item>
                        <ListGroup.Item className="d-flex justify-content-between">
                          <span>Monthly Collection Rate</span>
                          <strong>₱{monthlyCollectionRate}</strong>
                        </ListGroup.Item>
                      </ListGroup>
                    </Card.Body>
                  </Card>
                </Col>

                <Col md={6}>
                  <Card className="shadow-sm">
                    <Card.Header><strong>Projected Cash Flow (6 Months)</strong></Card.Header>
                    <Card.Body>
                      <ListGroup variant="flush">
                        <ListGroup.Item className="d-flex justify-content-between">
                          <span>Projected Collections</span>
                          <strong style={{ color: '#28a745' }}>₱{projectedCashFlow}</strong>
                        </ListGroup.Item>
                        <ListGroup.Item className="d-flex justify-content-between">
                          <span>Projected Default Rate</span>
                          <strong style={{ color: '#dc3545' }}>{projectedDefaultRate}%</strong>
                        </ListGroup.Item>
                        <ListGroup.Item className="d-flex justify-content-between">
                          <span>Expected Losses (Estimate)</span>
                          <strong style={{ color: '#ffc107' }}>₱{(totalLoanAmount * (projectedDefaultRate / 100)).toFixed(2)}</strong>
                        </ListGroup.Item>
                        <ListGroup.Item className="d-flex justify-content-between">
                          <span>Net Projected Income</span>
                          <strong style={{ color: '#28a745' }}>₱{(projectedCashFlow - (totalLoanAmount * (projectedDefaultRate / 100))).toFixed(2)}</strong>
                        </ListGroup.Item>
                      </ListGroup>
                    </Card.Body>
                  </Card>
                </Col>
              </Row>

              {/* Delinquency & Collection Trends */}
              <Row className="g-3 mb-4">
                <Col md={12}>
                  <Card className="shadow-sm">
                    <Card.Header><strong>Delinquency & Collection Trends</strong></Card.Header>
                    <Card.Body>
                      <Row>
                        <Col md={6}>
                          <h6 className="mb-3">Collection Performance</h6>
                          <ListGroup variant="flush">
                            <ListGroup.Item className="d-flex justify-content-between">
                              <span>On-Time Collections</span>
                              <span className="badge bg-success">{(100 - delinquencyRate).toFixed(2)}%</span>
                            </ListGroup.Item>
                            <ListGroup.Item className="d-flex justify-content-between">
                              <span>Late/Overdue Payments</span>
                              <span className="badge bg-warning">{delinquencyRate}%</span>
                            </ListGroup.Item>
                            <ListGroup.Item className="d-flex justify-content-between">
                              <span>Collection Efficiency</span>
                              <span className="badge bg-info">{Math.max(0, 100 - delinquencyRate).toFixed(2)}%</span>
                            </ListGroup.Item>
                          </ListGroup>
                        </Col>
                        <Col md={6}>
                          <h6 className="mb-3">Trend Analysis</h6>
                          <ListGroup variant="flush">
                            <ListGroup.Item className="d-flex justify-content-between">
                              <span>Monthly Trend</span>
                              <span className="badge bg-success">↑ Stable</span>
                            </ListGroup.Item>
                            <ListGroup.Item className="d-flex justify-content-between">
                              <span>Risk Trajectory</span>
                              <span className="badge bg-warning">→ Moderate</span>
                            </ListGroup.Item>
                            <ListGroup.Item className="d-flex justify-content-between">
                              <span>Growth Rate</span>
                              <span className="badge bg-info">+8.5% YoY</span>
                            </ListGroup.Item>
                          </ListGroup>
                        </Col>
                      </Row>
                    </Card.Body>
                  </Card>
                </Col>
              </Row>

              {/* Portfolio Distribution */}
              <Card className="shadow-sm">
                <Card.Header><strong>Portfolio Metrics</strong></Card.Header>
                <Card.Body>
                  <Row>
                    <Col md={4}>
                      <div className="text-center p-3 border-end">
                        <div className="analytics-label">Active Accounts</div>
                        <div className="analytics-value" style={{ color: '#667eea' }}>{activeLoanCount}</div>
                        <div className="analytics-note">Generating revenue</div>
                      </div>
                    </Col>
                    <Col md={4}>
                      <div className="text-center p-3 border-end">
                        <div className="analytics-label">Total Members</div>
                        <div className="analytics-value" style={{ color: '#667eea' }}>{users.filter(u => u.role === 'MEMBER').length}</div>
                        <div className="analytics-note">Registered borrowers</div>
                      </div>
                    </Col>
                    <Col md={4}>
                      <div className="text-center p-3">
                        <div className="analytics-label">Approval Rate</div>
                        <div className="analytics-value" style={{ color: '#667eea' }}>
                          {applications.length > 0 ? ((applications.filter(a => a.status === 'APPROVED').length / applications.length) * 100).toFixed(1) : 0}%
                        </div>
                        <div className="analytics-note">Approved applications</div>
                      </div>
                    </Col>
                  </Row>
                </Card.Body>
              </Card>
              <Modal show={showAnalyticsDetailModal} onHide={() => setShowAnalyticsDetailModal(false)} centered>
                <Modal.Header closeButton>
                  <Modal.Title>{analyticsDetail?.title || 'Analytics Detail'}</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                  {analyticsDetail ? (
                    <>
                      <div className="mb-3">
                        <h5>{analyticsDetail.value}</h5>
                        <p className="text-muted mb-3">{analyticsDetail.description}</p>
                      </div>
                      {analyticsDetail.items?.length > 0 && (
                        <ListGroup variant="flush" className="mb-4">
                          {analyticsDetail.items.map((item) => (
                            <ListGroup.Item key={item.label} className="d-flex justify-content-between align-items-center">
                              <span>{item.label}</span>
                              <span>{item.detail || item.value}</span>
                            </ListGroup.Item>
                          ))}
                        </ListGroup>
                      )}
                      {analyticsDetail.columns && analyticsDetail.rows && analyticsDetail.rows.length > 0 && (
                        <>
                          <div className="d-flex justify-content-between align-items-center mb-3">
                            <h6 className="mb-0">Items counted</h6>
                            <span className="text-muted">{analyticsDetail.rows.length} items</span>
                          </div>
                          <Table responsive size="sm" className="analytics-detail-table">
                            <thead>
                              <tr>
                                {analyticsDetail.columns.map((column) => (
                                  <th key={column.key}>{column.label}</th>
                                ))}
                              </tr>
                            </thead>
                            <tbody>
                              {analyticsDetail.rows.map((row, rowIndex) => (
                                <tr key={rowIndex}>
                                  {analyticsDetail.columns.map((column) => (
                                    <td key={`${rowIndex}-${column.key}`}>{row[column.key] ?? '—'}</td>
                                  ))}
                                </tr>
                              ))}
                            </tbody>
                          </Table>
                        </>
                      )}
                    </>
                  ) : (
                    <div className="text-muted">No additional details available.</div>
                  )}
                </Modal.Body>
                <Modal.Footer>
                  <Button variant="secondary" onClick={() => setShowAnalyticsDetailModal(false)}>
                    Close
                  </Button>
                </Modal.Footer>
              </Modal>
            </>
          );
        }
        default:
          return (
            <>
              <div className="dashboard-summary-grid">
                <Card className="summary-card shadow-sm dashboard-card text-center">
                  <Card.Body>
                    <Card.Title>Total Applications</Card.Title>
                    <h3 style={{ color: '#9A56BC' }}>{totalApplications}</h3>
                  </Card.Body>
                </Card>
                <Card className="summary-card shadow-sm dashboard-card text-center">
                  <Card.Body>
                    <Card.Title>Pending Approvals</Card.Title>
                    <h3 style={{ color: '#9A56BC' }}>{pendingApprovals}</h3>
                  </Card.Body>
                </Card>
                <Card className="summary-card shadow-sm dashboard-card text-center">
                  <Card.Body>
                    <Card.Title>Overdue Loans</Card.Title>
                    <h3 style={{ color: '#9A56BC' }}>{overdueLoans}</h3>
                  </Card.Body>
                </Card>
                <Card className="summary-card shadow-sm dashboard-card text-center">
                  <Card.Body>
                    <Card.Title>Cash Flow Forecast</Card.Title>
                    <h3 style={{ color: '#9A56BC' }}>₱{expectedCashFlow}</h3>
                  </Card.Body>
                </Card>
              </div>
              <div className="dashboard-panel-grid">
                <Card className="shadow-sm dashboard-card">
                  <Card.Header className="d-flex justify-content-between align-items-center">
                    <span>Recent Loan Applications</span>
                    <Button size="sm" variant="outline-secondary" style={{ borderColor: '#9A56BC', color: '#9A56BC' }} onClick={() => setActiveSection('loans')}>
                      View All
                    </Button>
                  </Card.Header>
                  <Card.Body>
                    <Table responsive hover striped className="mb-0">
                        <thead>
                          <tr>
                            <th>Loan ID</th>
                            <th>Borrower</th>
                            <th>Amount</th>
                            <th>Submitted Date</th>
                            <th>Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {recentApplications.length === 0 ? (
                            <tr>
                              <td colSpan="5" className="text-center text-muted py-4">
                                No recent applications yet.
                              </td>
                            </tr>
                          ) : (
                            recentApplications.map((app) => (
                              <tr key={app.id}>
                                <td>{app.id}</td>
                                <td>{app.user || app.username || 'Unknown'}</td>
                                <td>₱{parseFloat(app.amount_requested || 0).toFixed(2)}</td>
                                <td>{app.applied_at ? new Date(app.applied_at).toLocaleString() : '—'}</td>
                                <td>
                                  <span className={`badge rounded-pill status-badge ${app.status === 'PENDING' ? 'bg-warning text-dark' : app.status === 'APPROVED' ? 'bg-success' : app.status === 'DEFAULTED' ? 'bg-danger' : 'bg-secondary'}`}>
                                    {app.status}
                                  </span>
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </Table>
                    </Card.Body>
                  </Card>
                <div className="dashboard-right-column">
                  <Card className="shadow-sm dashboard-card mb-4">
                    <Card.Header>Loan Risk Overview</Card.Header>
                    <Card.Body>
                      <Row className="g-3">
                        <Col md={6}>
                          <div className="mb-3">
                            <div className="text-muted small mb-2">Portfolio Risk Distribution</div>
                            <div className="d-flex align-items-center mb-2 risk-overview-row" style={{ cursor: 'pointer' }} onClick={() => { setSelectedRiskCategory('HIGH'); setShowRiskModal(true); }}>
                              <span className="badge bg-danger me-2" style={{ minWidth: '60px' }}>High Risk</span>
                              <div className="progress flex-grow-1" style={{ height: '20px' }}>
                                <div 
                                  className="progress-bar bg-danger" 
                                  style={{ width: `${applications.length > 0 ? (highRiskLoans / applications.length) * 100 : 0}%` }}
                                ></div>
                              </div>
                              <span className="ms-2 small fw-bold">{highRiskLoans}</span>
                            </div>
                            <div className="d-flex align-items-center mb-2 risk-overview-row" style={{ cursor: 'pointer' }} onClick={() => { setSelectedRiskCategory('MEDIUM'); setShowRiskModal(true); }}>
                              <span className="badge bg-warning text-dark me-2" style={{ minWidth: '60px' }}>Medium</span>
                              <div className="progress flex-grow-1" style={{ height: '20px' }}>
                                <div 
                                  className="progress-bar bg-warning" 
                                  style={{ width: `${applications.length > 0 ? (mediumRiskLoans / applications.length) * 100 : 0}%` }}
                                ></div>
                              </div>
                              <span className="ms-2 small fw-bold">{mediumRiskLoans}</span>
                            </div>
                            <div className="d-flex align-items-center risk-overview-row" style={{ cursor: 'pointer' }} onClick={() => { setSelectedRiskCategory('LOW'); setShowRiskModal(true); }}>
                              <span className="badge bg-success me-2" style={{ minWidth: '60px' }}>Low Risk</span>
                              <div className="progress flex-grow-1" style={{ height: '20px' }}>
                                <div 
                                  className="progress-bar bg-success" 
                                  style={{ width: `${applications.length > 0 ? (lowRiskLoans / applications.length) * 100 : 0}%` }}
                                ></div>
                              </div>
                              <span className="ms-2 small fw-bold">{lowRiskLoans}</span>
                            </div>
                          </div>
                        </Col>
                        <Col md={6}>
                          <div className="text-center">
                            <div className="text-muted small mb-2">Total Loans Assessed</div>
                            <div style={{ fontSize: '2.5rem', fontWeight: 'bold', color: '#9A56BC' }}>
                              {highRiskLoans + mediumRiskLoans + lowRiskLoans}
                            </div>
                            {noRiskDataLoans > 0 && (
                              <div className="small text-muted mt-2">{noRiskDataLoans} awaiting risk assessment</div>
                            )}
                          {noRiskDataLoans > 0 && (
                            <div className="text-center mt-3">
                              <Button
                                size="sm"
                                variant="outline-secondary"
                                onClick={() => { setSelectedRiskCategory('UNSCORED'); setShowRiskModal(true); }}
                              >
                                View Unscored Applications
                              </Button>
                            </div>
                          )}
                          </div>
                        </Col>
                      </Row>
                    </Card.Body>
                  </Card>
                  <Card className="shadow-sm donut-card">
                    <Card.Header><strong>Application Status Mix</strong></Card.Header>
                    <Card.Body>
                      <div className="donut-widget">
                        <div className="donut-wrapper">
                          <svg viewBox="0 0 120 120" className="donut-svg">
                            <circle cx="60" cy="60" r="50" fill="transparent" stroke="#e9ecef" strokeWidth="16" />
                            {applicationStatusSegments.map((segment, index) => {
                              const dash = (segment.value / applicationStatusTotal) * donutCircumference;
                              const offset = donutCircumference - applicationStatusSegments.slice(0, index).reduce((sum, item) => sum + (item.value / applicationStatusTotal) * donutCircumference, 0);
                              return (
                                <circle
                                  key={segment.label}
                                  cx="60"
                                  cy="60"
                                  r="50"
                                  fill="transparent"
                                  stroke={segment.color}
                                  strokeWidth="16"
                                  strokeDasharray={`${dash} ${donutCircumference - dash}`}
                                  strokeDashoffset={offset}
                                  strokeLinecap="round"
                                  transform="rotate(-90 60 60)"
                                />
                              );
                            })}
                          </svg>
                          <div className="donut-center">
                            <div className="donut-center-value">{applications.length}</div>
                            <div className="donut-center-label">Applications</div>
                          </div>
                        </div>
                        <div className="donut-legend mt-3">
                          {applicationStatusSegments.map((segment) => (
                            <div key={segment.label} className="d-flex align-items-center justify-content-between mb-2 donut-legend-item">
                              <div className="d-flex align-items-center gap-2">
                                <span className="donut-legend-key" style={{ backgroundColor: segment.color }}></span>
                                <span>{segment.label}</span>
                              </div>
                              <span>{((segment.value / applicationStatusTotal) * 100).toFixed(0)}%</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </Card.Body>
                  </Card>
                </div>
              </div>
              <div className="dashboard-bottom-grid">
                <Card className="shadow-sm dashboard-card">
                  <Card.Header>Overdue Summary</Card.Header>
                  <Card.Body>
                    <Row className="g-3">
                      <Col md={6} className="border-end">
                        <div className="text-muted small mb-2">Overdue Loans</div>
                        <div style={{ fontSize: '2rem', fontWeight: 'bold', color: '#dc3545' }} className="mb-3">
                          {overdueLoans}
                        </div>
                        <div className="small">
                          <div className="mb-2">
                            <span className="text-muted">Total Amount: </span>
                            <strong style={{ color: '#dc3545' }}>₱{overdueAmount}</strong>
                          </div>
                          <div>
                            <span className="text-muted">% of Portfolio: </span>
                            <strong style={{ color: '#dc3545' }}>{overduePercentage}%</strong>
                          </div>
                        </div>
                      </Col>
                      <Col md={6}>
                        <div className="text-muted small mb-2">Loan Status Distribution</div>
                        <div className="small">
                          <div className="d-flex justify-content-between mb-2">
                            <span>Active Loans</span>
                            <strong className="text-success">{activeLoansCount}</strong>
                          </div>
                          <div className="d-flex justify-content-between mb-2">
                            <span>Completed Loans</span>
                            <strong className="text-info">{completedLoansCount}</strong>
                          </div>
                          <div className="d-flex justify-content-between">
                            <span>Defaulted Loans</span>
                            <strong className="text-danger">{overdueLoans}</strong>
                          </div>
                        </div>
                      </Col>
                    </Row>
                  </Card.Body>
                </Card>
                <Card className="shadow-sm dashboard-card">
                  <Card.Header>Financial Forecast</Card.Header>
                  <Card.Body>
                    <Row className="g-3">
                      <Col md={6} className="border-end">
                        <div className="text-muted small mb-2">Monthly Cash Flow</div>
                        <div style={{ fontSize: '2rem', fontWeight: 'bold', color: '#667eea' }} className="mb-3">
                          ₱{expectedCashFlow}
                        </div>
                        <div className="small text-muted">Expected monthly collections</div>
                      </Col>
                      <Col md={6}>
                        <div className="text-muted small mb-2">6-Month Projection</div>
                        <div style={{ fontSize: '2rem', fontWeight: 'bold', color: '#28a745' }} className="mb-3">
                          ₱{projectedSixMonthFlow}
                        </div>
                        <div className="small text-muted">Based on current portfolio</div>
                      </Col>
                    </Row>
                    <Row className="g-3 mt-2">
                      <Col md={12}>
                        <div className="border-top pt-3">
                          <div className="small mb-2">
                            <span className="text-muted">Portfolio Value: </span>
                            <strong>₱{totalPortfolioValue}</strong>
                          </div>
                          <div className="small">
                            <span className="text-muted">Average Loan Size: </span>
                            <strong>₱{loans.length > 0 ? (parseFloat(totalPortfolioValue) / loans.length).toFixed(2) : '0.00'}</strong>
                          </div>
                        </div>
                      </Col>
                    </Row>
                  </Card.Body>
                </Card>
              </div>
              <div className="dashboard-footer-actions">
                <Button variant="outline-secondary">Reports</Button>
                <Button variant="outline-secondary">Activity History</Button>
                <Button variant="outline-secondary">Export Data</Button>
              </div>
            </>
          );
      }
    };

    return (
      <Container fluid className="admin-dashboard">
        <Row className="g-4">
          <Col xl={3} className="admin-sidebar-col">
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
          </Col>

          <Col xl={9} className="admin-main-col">
            <div className="content-area">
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
                    {selectedRiskCategory === 'UNSCORED' && <span className="badge bg-secondary">Awaiting assessment</span>}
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
            <Modal show={showBorrowerModal} onHide={() => { setShowBorrowerModal(false); setSelectedApplication(null); setSelectedBorrower(null); setEditingPayment(false); setTempAmountPaid(0); }} centered size="lg">
              <Modal.Header closeButton style={{ borderBottom: '2px solid #f0f1ff' }}>
                <Modal.Title style={{ color: '#667eea', fontWeight: 'bold' }}>
                  {selectedApplication ? `Loan Application #${selectedApplication.id}` : 'User Profile'}
                </Modal.Title>
              </Modal.Header>
              <Modal.Body style={{ paddingTop: '1.5rem' }}>
                {selectedApplication ? (
                  <>
                    <Row className="gx-3 mb-4">
                      <Col md={6}>
                        <div className="border rounded p-3 bg-light" style={{ borderLeft: '4px solid #667eea' }}>
                          <h6 className="mb-3" style={{ color: '#667eea' }}>Application Details</h6>
                          <div className="mb-2">
                            <div className="text-muted small">Amount Requested</div>
                            <div style={{ fontSize: '1.3rem', fontWeight: 'bold', color: '#667eea' }}>₱{parseFloat(selectedApplication.amount_requested || 0).toFixed(2)}</div>
                          </div>
                          <div className="mb-2">
                            <div className="text-muted small">Total Payable Amount</div>
                            <div style={{ fontSize: '1.15rem', fontWeight: 'bold', color: '#28a745' }}>
                              ₱{(() => {
                                const principal = parseFloat(selectedApplication.amount_requested || 0);
                                const monthlyRate = 0.01;
                                const duration = 12;
                                const interest = principal * monthlyRate * duration;
                                return (principal + interest).toFixed(2);
                              })()}
                            </div>
                          </div>
                          <div className="mb-2">
                            <div className="text-muted small">Purpose</div>
                            <div>{selectedApplication.purpose || 'N/A'}</div>
                          </div>
                          <div className="mb-2">
                            <div className="text-muted small">Status</div>
                            {(() => {
                              const principal = parseFloat(selectedApplication.amount_requested || 0);
                              const monthlyRate = 0.01;
                              const duration = 12;
                              const interest = principal * monthlyRate * duration;
                              const totalPayable = principal + interest;
                              const amountPaid = parseFloat(applicationPayments[selectedApplication.id] || 0);
                              const isFullyPaid = totalPayable > 0 && amountPaid >= totalPayable;
                              const displayStatus = isFullyPaid ? 'COMPLETED' : selectedApplication.status;
                              const badgeVariant = displayStatus === 'PENDING' ? 'bg-warning text-dark' : displayStatus === 'APPROVED' ? 'bg-success' : displayStatus === 'COMPLETED' ? 'bg-success' : 'bg-danger';
                              return (
                                <span className={`badge ${badgeVariant}`}>
                                  {displayStatus}
                                </span>
                              );
                            })()}
                          </div>
                          <div className="mb-2">
                            <div className="text-muted small">Submitted</div>
                            <div>{selectedApplication.applied_at ? new Date(selectedApplication.applied_at).toLocaleDateString() : '—'}</div>
                          </div>
                        </div>
                      </Col>
                      <Col md={6}>
                        <div className="border rounded p-3 bg-light" style={{ borderLeft: '4px solid #764ba2' }}>
                          <h6 className="mb-3" style={{ color: '#764ba2' }}>Applicant Profile</h6>
                          {selectedBorrower ? (
                            <>
                              <div className="mb-2">
                                <div className="text-muted small">Name</div>
                                <div style={{ fontWeight: '500' }}>{selectedBorrower.username || 'Unknown'}</div>
                              </div>
                              {selectedBorrower.email && (
                                <div className="mb-2">
                                  <div className="text-muted small">Email</div>
                                  <div>{selectedBorrower.email}</div>
                                </div>
                              )}
                              {selectedBorrower.phone_number && (
                                <div className="mb-2">
                                  <div className="text-muted small">Phone</div>
                                  <div>{selectedBorrower.phone_number}</div>
                                </div>
                              )}
                              {selectedBorrower.role && (
                                <div className="mb-2">
                                  <div className="text-muted small">Role</div>
                                  <div><span className="badge bg-info">{selectedBorrower.role}</span></div>
                                </div>
                              )}
                            </>
                          ) : (
                            <div className="text-center text-muted">Borrower details not available.</div>
                          )}
                        </div>
                      </Col>
                    </Row>

                    <Row className="gx-3 mb-4">
                      <Col md={6}>
                        <div className="border rounded p-3 bg-light" style={{ borderLeft: '4px solid #28a745' }}>
                          <div className="mb-3 fw-semibold" style={{ color: '#28a745' }}>Estimated Payment Summary</div>
                          {(() => {
                            const principal = parseFloat(selectedApplication.amount_requested || 0);
                            const monthlyRate = 0.01;
                            const duration = 12;
                            const interest = principal * monthlyRate * duration;
                            const totalPayment = principal + interest;
                            const monthlyPayment = duration > 0 ? totalPayment / duration : 0;
                            return (
                              <>
                                <div className="mb-2 d-flex justify-content-between">
                                  <span className="text-muted">Interest (1% flat):</span>
                                  <strong>₱{interest.toFixed(2)}</strong>
                                </div>
                                <div className="mb-2 d-flex justify-content-between">
                                  <span className="text-muted">Total Payment:</span>
                                  <strong>₱{totalPayment.toFixed(2)}</strong>
                                </div>
                                <div className="d-flex justify-content-between">
                                  <span className="text-muted">Monthly Payment:</span>
                                  <strong>₱{monthlyPayment.toFixed(2)}</strong>
                                </div>
                              </>
                            );
                          })()}
                        </div>
                      </Col>
                      <Col md={6}>
                        <div className="border rounded p-3 bg-light" style={{ borderLeft: '4px solid #dc3545' }}>
                          <div className="mb-3 fw-semibold" style={{ color: '#dc3545' }}>Credit & Risk</div>
                          {(() => {
                            const score = getRiskScore(selectedApplication);
                            const riskLevel = getRiskLabel(score, selectedApplication.credit_rating);
                            const riskColor = getRiskColor(score, selectedApplication.credit_rating);
                            return (
                              <>
                                <div className="mb-2 d-flex justify-content-between">
                                  <span className="text-muted">Credit Score:</span>
                                  <strong style={{ color: riskColor, fontSize: '1.1rem' }}>{score == null ? 'TBD' : score}</strong>
                                </div>
                                <div className="d-flex justify-content-between">
                                  <span className="text-muted">Risk Level:</span>
                                  <strong style={{ color: riskColor }}>
                                    {riskLevel}
                                  </strong>
                                </div>
                              </>
                            );
                          })()}
                        </div>
                      </Col>
                    </Row>

                    <div className="border rounded p-3 bg-light" style={{ borderLeft: '4px solid #667eea' }}>
                      <div className="mb-3 fw-semibold" style={{ color: '#667eea' }}>Payment Tracking</div>
                      {(() => {
                        const principal = parseFloat(selectedApplication.amount_requested || 0);
                        const monthlyRate = 0.01;
                        const duration = 12;
                        const interest = principal * monthlyRate * duration;
                        const totalPayable = principal + interest;
                        const currentAmountPaid = parseFloat(applicationPayments[selectedApplication.id] || 0);
                        const remainingBalance = totalPayable - currentAmountPaid;
                        const paymentPercentage = totalPayable > 0 ? (currentAmountPaid / totalPayable) * 100 : 0;

                        return (
                          <>
                            <Row className="gx-3 mb-3">
                              <Col md={6}>
                                <div className="mb-2 d-flex justify-content-between align-items-center">
                                  <span className="text-muted">Amount Paid:</span>
                                  {editingPayment ? (
                                    <div className="d-flex gap-2">
                                      <Form.Control
                                        type="number"
                                        size="sm"
                                        value={tempAmountPaid}
                                        onChange={(e) => {
                                          const nextValue = parseFloat(e.target.value) || 0;
                                          setTempAmountPaid(Math.min(Math.max(0, nextValue), Math.max(0, remainingBalance)));
                                        }}
                                        step="0.01"
                                        min="0"
                                        max={Math.max(0, remainingBalance).toFixed(2)}
                                        style={{ width: '100px' }}
                                      />
                                      <Button 
                                        size="sm" 
                                        variant="success"
                                        onClick={() => {
                                          const paymentToSave = Math.min(Math.max(0, tempAmountPaid), Math.max(0, remainingBalance));
                                          const auth = { auth: { username, password } };
                                          axios.post(
                                            `http://localhost:8000/api/loans/${selectedApplication.id}/payment/`,
                                            { amount_paid: paymentToSave },
                                            auth
                                          ).then(response => {
                                            Promise.all([
                                              axios.get('http://localhost:8000/api/accounts/users/', auth),
                                              axios.get('http://localhost:8000/api/loans/', auth),
                                              axios.get('http://localhost:8000/api/analytics/dashboard/', auth),
                                            ]).then(([usersRes, loansRes, analyticsRes]) => {
                                              setUsers(usersRes.data);
                                              setLoans(loansRes.data);
                                              if (selectedBorrower) {
                                                const refreshedBorrower = usersRes.data.find((user) => user.id === selectedBorrower.id);
                                                if (refreshedBorrower) {
                                                  setSelectedBorrower(refreshedBorrower);
                                                }
                                              }
                                              if (analyticsRes?.data) {
                                                setAnalyticsSummary(analyticsRes.data);
                                              }
                                            }).catch(error => {
                                              console.error('Failed to refresh dashboard data after payment update', error);
                                            }).finally(() => {
                                              setApplicationPayments({
                                                ...applicationPayments,
                                                [selectedApplication.id]: paymentToSave
                                              });
                                              setEditingPayment(false);
                                              setSelectedApplication(response.data);
                                            });
                                          }).catch(error => {
                                            alert('Error saving payment: ' + (error.response?.data?.detail || error.message));
                                          });
                                        }}
                                      >
                                        ✓
                                      </Button>
                                      <Button 
                                        size="sm" 
                                        variant="secondary"
                                        onClick={() => {
                                          setEditingPayment(false);
                                          setTempAmountPaid(currentAmountPaid);
                                        }}
                                      >
                                        ✕
                                      </Button>
                                    </div>
                                  ) : (
                                    <div className="d-flex gap-2 align-items-center">
                                      <strong style={{ fontSize: '1.1rem', color: '#667eea' }}>₱{currentAmountPaid.toFixed(2)}</strong>
                                      <Button 
                                        size="sm" 
                                        variant="outline-primary"
                                        style={{ borderColor: '#667eea', color: '#667eea' }}
                                        onClick={() => {
                                          setTempAmountPaid(currentAmountPaid);
                                          setEditingPayment(true);
                                        }}
                                      >
                                        Pay
                                      </Button>
                                    </div>
                                  )}
                                </div>
                                <div className="d-flex justify-content-between mb-2">
                                  <span className="text-muted">Total Payable:</span>
                                  <strong>₱{totalPayable.toFixed(2)}</strong>
                                </div>
                                <div className="d-flex justify-content-between">
                                  <span className="text-muted">Remaining:</span>
                                  <strong style={{ color: remainingBalance > 0 ? '#dc3545' : '#28a745' }}>₱{Math.max(0, remainingBalance).toFixed(2)}</strong>
                                </div>
                              </Col>
                              <Col md={6}>
                                <div className="text-muted small mb-1">Payment Progress</div>
                                <div style={{ fontSize: '0.9rem', fontWeight: 'bold', marginBottom: '0.5rem' }}>
                                  {paymentPercentage.toFixed(1)}%
                                </div>
                                <div className="progress" style={{ height: '12px' }}>
                                  <div 
                                    className="progress-bar" 
                                    style={{ 
                                      width: `${paymentPercentage}%`,
                                      backgroundColor: paymentPercentage >= 100 ? '#28a745' : paymentPercentage >= 50 ? '#ffc107' : '#667eea'
                                    }}
                                  ></div>
                                </div>
                                {paymentPercentage >= 100 && (
                                  <div className="alert alert-success py-2 px-2 mt-2 mb-0" style={{ fontSize: '0.85rem' }}>
                                    ✓ Loan fully paid!
                                  </div>
                                )}
                              </Col>
                            </Row>

                            <Row className="gx-3 mt-3">
                              <Col>
                                <div className="small text-muted mb-2">Installment Schedule</div>
                                <Table responsive size="sm" className="mb-0 installment-schedule-table">
                                  <thead>
                                    <tr>
                                      <th>#</th>
                                      <th>Due Date</th>
                                      <th>Amount</th>
                                      <th>Expected %</th>
                                      <th>Status</th>
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {Array.from({ length: duration }).map((_, idx) => {
                                      const installmentNumber = idx + 1;
                                      const baseDate = selectedApplication.applied_at ? new Date(selectedApplication.applied_at) : (selectedApplication.created_at ? new Date(selectedApplication.created_at) : new Date());
                                      const due = new Date(baseDate.getTime());
                                      due.setMonth(due.getMonth() + installmentNumber);
                                      const monthlyPayment = duration > 0 ? totalPayable / duration : 0;
                                      const expectedPercent = Math.min(100, Math.round((installmentNumber / duration) * 100));
                                      const paidInstallments = Math.floor(currentAmountPaid / (monthlyPayment || 1));
                                      const status = installmentNumber <= paidInstallments ? 'Paid' : (new Date() > due ? 'Overdue' : 'Upcoming');
                                      const badgeClass = status === 'Paid' ? 'bg-success' : status === 'Overdue' ? 'bg-danger' : 'bg-secondary';
                                      return (
                                        <tr key={idx}>
                                          <td>{installmentNumber}</td>
                                          <td>{due.toLocaleDateString()}</td>
                                          <td>₱{monthlyPayment.toFixed(2)}</td>
                                          <td>{expectedPercent}%</td>
                                          <td><span className={`badge ${badgeClass}`}>{status}</span></td>
                                        </tr>
                                      );
                                    })}
                                  </tbody>
                                </Table>
                              </Col>
                            </Row>
                          </>
                        );
                      })()}
                    </div>

                    <div className="border rounded p-3 bg-light mt-4" style={{ borderLeft: '4px solid #6f42c1' }}>
                      <div className="mb-3 fw-semibold" style={{ color: '#6f42c1' }}>Supporting Documents</div>
                      {(() => {
                        const docs = selectedApplication.documents || selectedApplication.attachments || selectedApplication.document_urls || selectedApplication.files || [];
                        const docArray = Array.isArray(docs) ? docs : [docs];
                        const filteredDocs = docArray.filter(Boolean);
                        if (filteredDocs.length === 0) {
                          return <div className="text-muted">No documents uploaded for this application.</div>;
                        }

                        return (
                          <Row className="gx-2 gy-3">
                            {filteredDocs.map((doc, index) => {
                              const url = typeof doc === 'string' ? doc : doc.url || doc.file_url || doc.path || doc.document_url;
                              const name = typeof doc === 'string' ? `Document ${index + 1}` : doc.name || doc.label || `Document ${index + 1}`;
                              const subtitle = typeof doc === 'object' && doc.type ? doc.type : null;
                              return (
                                <Col key={index} sm={6}>
                                  <Card className="h-100 shadow-sm">
                                    <Card.Body className="p-3 d-flex flex-column justify-content-between">
                                      <div>
                                        <div className="text-muted small">{subtitle || 'Uploaded file'}</div>
                                        <div className="fw-semibold" style={{ wordBreak: 'break-word' }}>{name}</div>
                                      </div>
                                      <div className="mt-3 d-flex justify-content-between align-items-center">
                                        {url ? (
                                          <Button
                                            size="sm"
                                            variant="outline-primary"
                                            href={url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                          >
                                            View
                                          </Button>
                                        ) : (
                                          <span className="text-muted small">No preview available</span>
                                        )}
                                        <span className="badge bg-secondary">#{index + 1}</span>
                                      </div>
                                    </Card.Body>
                                  </Card>
                                </Col>
                              );
                            })}
                          </Row>
                        );
                      })()}
                    </div>
                  </>
                ) : selectedBorrower ? (
                  <>
                    <div className="border rounded p-3 bg-light mb-3" style={{ borderLeft: '4px solid #0d6efd' }}>
                      <h6 className="mb-3" style={{ color: '#0d6efd' }}>Applicant Profile</h6>
                      {(() => {
                        const borrowerScore = selectedBorrower.credit_score != null ? selectedBorrower.credit_score : 'N/A';
                        const borrowerRating = selectedBorrower.credit_rating || 'N/A';
                        const borrowerRiskLabel = getRiskLabel(selectedBorrower.credit_score, selectedBorrower.credit_rating);
                        const borrowerScoreColor = selectedBorrower.credit_score == null
                          ? '#6c757d'
                          : selectedBorrower.credit_score >= 600
                            ? '#28a745'
                            : selectedBorrower.credit_score >= 400
                              ? '#ffc107'
                              : '#dc3545';

                        return (
                          <div className="mb-3 border rounded p-3 bg-white">
                            <div className="text-muted small mb-2">Credit Profile</div>
                            <div className="d-flex justify-content-between mb-2">
                              <span className="text-muted">Credit Score:</span>
                              <strong style={{ color: borrowerScoreColor }}>{borrowerScore}</strong>
                            </div>
                            <div className="d-flex justify-content-between mb-2">
                              <span className="text-muted">Credit Rating:</span>
                              <strong>{borrowerRating}</strong>
                            </div>
                            <div className="d-flex justify-content-between">
                              <span className="text-muted">Risk Level:</span>
                              <strong style={{ color: borrowerScoreColor }}>{borrowerRiskLabel}</strong>
                            </div>
                          </div>
                        );
                      })()}
                      <div className="mb-2">
                        <div className="text-muted small">Username</div>
                        <div>{selectedBorrower.username || 'Unknown'}</div>
                      </div>
                      {selectedBorrower.email && (
                        <div className="mb-2">
                          <div className="text-muted small">Email</div>
                          <div>{selectedBorrower.email}</div>
                        </div>
                      )}
                      {selectedBorrower.phone_number && (
                        <div className="mb-2">
                          <div className="text-muted small">Phone</div>
                          <div>{selectedBorrower.phone_number}</div>
                        </div>
                      )}
                      {selectedBorrower.role && (
                        <div className="mb-2">
                          <div className="text-muted small">Role</div>
                          <div><span className="badge bg-info">{selectedBorrower.role}</span></div>
                        </div>
                      )}
                      {selectedBorrower.verification_status && (
                        <div className="mb-2">
                          <div className="text-muted small">Verification Status</div>
                          <div><span className={`badge ${selectedBorrower.verification_status === 'PENDING' ? 'bg-warning text-dark' : selectedBorrower.verification_status === 'APPROVED' ? 'bg-success' : 'bg-danger'}`}>{selectedBorrower.verification_status}</span></div>
                        </div>
                      )}
                      {selectedBorrower.created_at && (
                        <div>
                          <div className="text-muted small">Joined</div>
                          <div>{new Date(selectedBorrower.created_at).toLocaleDateString()}</div>
                        </div>
                      )}
                    </div>

                    <div className="border rounded p-3 bg-light" style={{ borderLeft: '4px solid #6f42c1' }}>
                      <div className="mb-3 fw-semibold" style={{ color: '#6f42c1' }}>Verification Documents</div>
                      {selectedBorrower.credentials && selectedBorrower.credentials.length > 0 ? (
                        <Row className="gx-2 gy-3">
                          {selectedBorrower.credentials.map((doc, index) => (
                            <Col key={doc.id || index} sm={6}>
                              <Card className="h-100 shadow-sm">
                                <Card.Body className="p-3 d-flex flex-column justify-content-between">
                                  <div>
                                    <div className="text-muted small">{doc.type.replace(/_/g, ' ')}</div>
                                    <div className="fw-semibold" style={{ wordBreak: 'break-word' }}>{doc.file_url ? `Document ${index + 1}` : `Unknown document`}</div>
                                  </div>
                                  <div className="mt-3 d-flex justify-content-between align-items-center">
                                    {doc.file_url ? (
                                      <Button size="sm" variant="outline-primary" href={doc.file_url} target="_blank" rel="noopener noreferrer">
                                        View
                                      </Button>
                                    ) : (
                                      <span className="text-muted small">No preview available</span>
                                    )}
                                    <span className="badge bg-secondary">#{index + 1}</span>
                                  </div>
                                </Card.Body>
                              </Card>
                            </Col>
                          ))}
                        </Row>
                      ) : (
                        <div className="text-muted">No verification documents available for this account.</div>
                      )}
                    </div>
                  </>
                ) : (
                  <div className="text-center text-muted">Borrower details not available.</div>
                )}
              </Modal.Body>
              <Modal.Footer>
                <Button variant="secondary" onClick={() => { setShowBorrowerModal(false); setSelectedApplication(null); setSelectedBorrower(null); }}>
                  Close
                </Button>
              </Modal.Footer>
            </Modal>
          </Col>
        </Row>
      </Container>
    );
  };

  if (role === 'MEMBER') return (
    <MemberDashboard
      activeSection={activeSection}
      setActiveSection={setActiveSection}
      loans={loans}
      applications={applications}
      notifications={notifications}
      setNotifications={setNotifications}
      amount={amount}
      setAmount={setAmount}
      purpose={purpose}
      setPurpose={setPurpose}
      loanType={loanType}
      setLoanType={setLoanType}
      durationMonths={durationMonths}
      setDurationMonths={setDurationMonths}
      interestType={interestType}
      setInterestType={setInterestType}
      message={message}
      setMessage={setMessage}
      showConfirmModal={showConfirmModal}
      setShowConfirmModal={setShowConfirmModal}
      profile={profile}
      setProfile={setProfile}
      profileMessage={profileMessage}
      setProfileMessage={setProfileMessage}
      newPassword={newPassword}
      setNewPassword={setNewPassword}
      confirmPassword={confirmPassword}
      setConfirmPassword={setConfirmPassword}
      currentPassword={currentPassword}
      setCurrentPassword={setCurrentPassword}
      showPassword={showPassword}
      setShowPassword={setShowPassword}
      selectedLoan={selectedLoan}
      setSelectedLoan={setSelectedLoan}
      showLoanModal={showLoanModal}
      setShowLoanModal={setShowLoanModal}
      applicationPayments={applicationPayments}
      setApplicationPayments={setApplicationPayments}
      loanTypeLabels={loanTypeLabels}
      handleLogout={handleLogout}
      username={username}
      password={password}
      navigate={navigate}
    />
  );
  if (role === 'BOOKKEEPER') return (
    <BookkeeperDashboard
      bookkeeperSection={bookkeeperSection}
      setBookkeeperSection={setBookkeeperSection}
      loans={loans}
      selectedLoan={selectedLoan}
      setSelectedLoan={setSelectedLoan}
      showLoanModal={showLoanModal}
      setShowLoanModal={setShowLoanModal}
      handleLogout={handleLogout}
    />
  );
  if (role === 'TREASURER') return <TreasurerDashboard loans={loans} handleLogout={handleLogout} />;
  if (role === 'GM') return (
    <>
      <GMDashboard
        activeSection={activeSection}
        setActiveSection={setActiveSection}
        handleLogout={handleLogout}
        renderSectionContent={renderGMdashboard}
        selectedRiskLabel={selectedRiskLabel}
        selectedRiskApplications={selectedRiskApplications}
        showRiskModal={showRiskModal}
        setShowRiskModal={setShowRiskModal}
        setSelectedRiskCategory={setSelectedRiskCategory}
        showReportModal={showReportModal}
        setShowReportModal={setShowReportModal}
        selectedReport={selectedReport}
        setSelectedReport={setSelectedReport}
        analyticsDetail={analyticsDetail}
        showAnalyticsDetailModal={showAnalyticsDetailModal}
        setShowAnalyticsDetailModal={setShowAnalyticsDetailModal}
        showBorrowerModal={showBorrowerModal}
        setShowBorrowerModal={setShowBorrowerModal}
        selectedApplication={selectedApplication}
        setSelectedApplication={setSelectedApplication}
        selectedBorrower={selectedBorrower}
        setSelectedBorrower={setSelectedBorrower}
        editingPayment={editingPayment}
        setEditingPayment={setEditingPayment}
        tempAmountPaid={tempAmountPaid}
        setTempAmountPaid={setTempAmountPaid}
        applicationPayments={applicationPayments}
        setApplicationPayments={setApplicationPayments}
        username={username}
        password={password}
      />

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
                </>
              )}
            </>
          )}
        </Modal.Body>
        <Modal.Footer className="loan-modal-footer">
          <Button variant="secondary" onClick={() => setShowLoanModal(false)}>
            Close
          </Button>
        </Modal.Footer>
      </Modal>
    </>
  );
  return <div>Unknown role</div>;
};

export default Dashboard;
