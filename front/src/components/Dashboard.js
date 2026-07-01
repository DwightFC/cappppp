import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Container, Row, Col, Card, Button, ListGroup, Form, Alert, Nav, InputGroup, Table, Modal } from 'react-bootstrap';
import MemberDashboard from './MemberDashboard';
import BookkeeperDashboard from './BookkeeperDashboard';
import TreasurerDashboard from './TreasurerDashboard';
import GMDashboard from './GMDashboard';
import '../styles/Dashboard.css';
import { calculateLoanSummary, groupLoanApplicationsByBorrower, isCompletedLoanApplication } from './loanGrouping';

const CURRENT_TERMS_VERSION = '2026-06-30-pay';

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
  const [reportUserFilterMode, setReportUserFilterMode] = useState('all');
  const [reportUserFilterId, setReportUserFilterId] = useState('');
  const [analyticsDetail, setAnalyticsDetail] = useState(null);
  const [showAnalyticsDetailModal, setShowAnalyticsDetailModal] = useState(false);
  const [accountSearch, setAccountSearch] = useState('');
  const [accountStatusFilter, setAccountStatusFilter] = useState('All');
  const [accountTab, setAccountTab] = useState('PENDING');
  const emptyAccountForm = {
    username: '',
    email: '',
    phone_number: '',
    role: 'MEMBER',
    password: '',
  };
  const [showAccountModal, setShowAccountModal] = useState(false);
  const [accountModalMode, setAccountModalMode] = useState('create');
  const [accountForm, setAccountForm] = useState(emptyAccountForm);
  const [accountFormMessage, setAccountFormMessage] = useState('');
  const [accountSaving, setAccountSaving] = useState(false);
  const [showCreateAccountConfirmModal, setShowCreateAccountConfirmModal] = useState(false);
  const [editingAccountId, setEditingAccountId] = useState(null);
  const [idUploadFiles, setIdUploadFiles] = useState({ first: null, second: null });
  const [idUploadMessage, setIdUploadMessage] = useState('');
  const [idUploadSaving, setIdUploadSaving] = useState(false);
  const [idGateBypassed, setIdGateBypassed] = useState(sessionStorage.getItem('idGateBypassed') === 'true');
  const [memberProfileLoaded, setMemberProfileLoaded] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [termsMessage, setTermsMessage] = useState('');
  const [termsSaving, setTermsSaving] = useState(false);
  const [selectedLoan, setSelectedLoan] = useState(null);
  const [showLoanModal, setShowLoanModal] = useState(false);
  const [showApproveConfirmModal, setShowApproveConfirmModal] = useState(false);
  const [approvalSaving, setApprovalSaving] = useState(false);
  const [showPaymentConfirmModal, setShowPaymentConfirmModal] = useState(false);
  const [paymentConfirmSaving, setPaymentConfirmSaving] = useState(false);
  const [pendingInstallmentPayment, setPendingInstallmentPayment] = useState(null);
  const [showUserApproveConfirmModal, setShowUserApproveConfirmModal] = useState(false);
  const [userApprovalSaving, setUserApprovalSaving] = useState(false);
  const [selectedRiskCategory, setSelectedRiskCategory] = useState(null);
  const [showRiskModal, setShowRiskModal] = useState(false);
  const [analyticsSummary, setAnalyticsSummary] = useState(null);
  const [expandedBorrowers, setExpandedBorrowers] = useState({});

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
      if (normalizedRating === 'poor' || normalizedRating === 'high risk' || normalizedRating === 'high') return 'HIGH';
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
          setMemberProfileLoaded(false);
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
          setMemberProfileLoaded(true);
        }
      } catch (error) {
        console.error('Failed to fetch dashboard data', error);
        if (role === 'MEMBER') {
          setMemberProfileLoaded(true);
        }
      }
    };

    fetchData();
  }, [username, password, role]);

  const handleLogout = async () => {
    localStorage.removeItem('username');
    localStorage.removeItem('password');
    localStorage.removeItem('role');
    sessionStorage.removeItem('idGateBypassed');
    navigate('/login');
  };

  const getValidIdCount = () => (
    profile.credentials || []
  ).filter((credential) => credential.type === 'VALID_ID').length;

  const refreshProfile = async () => {
    const res = await axios.get('http://localhost:8000/api/accounts/me/', { auth: { username, password } });
    setProfile(res.data);
    return res.data;
  };

  const hasAcceptedCurrentTerms = () => Boolean(
    profile.terms_accepted_at && profile.terms_version === CURRENT_TERMS_VERSION
  );

  const acceptTerms = async (event) => {
    event.preventDefault();
    setTermsMessage('');

    if (!termsAccepted) {
      setTermsMessage('Please confirm that you accept the terms and conditions.');
      return;
    }

    try {
      setTermsSaving(true);
      const res = await axios.post(
        'http://localhost:8000/api/accounts/terms/accept/',
        { accepted: true },
        { auth: { username, password } }
      );
      setProfile(res.data);
      setTermsMessage('Terms accepted. You can continue.');
    } catch (err) {
      setTermsMessage(err.response?.data?.detail || 'Unable to accept terms right now.');
    } finally {
      setTermsSaving(false);
    }
  };

  const uploadValidIds = async (event) => {
    event.preventDefault();
    setIdUploadMessage('');

    const files = [idUploadFiles.first, idUploadFiles.second].filter(Boolean);
    if (files.length === 0) {
      setIdUploadMessage('Please select at least one valid ID file to upload.');
      return;
    }

    try {
      setIdUploadSaving(true);
      for (const file of files) {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('type', 'VALID_ID');
        await axios.post('http://localhost:8000/api/accounts/credentials/upload/', formData, {
          auth: { username, password },
          headers: { 'Content-Type': 'multipart/form-data' },
        });
      }
      const updatedProfile = await refreshProfile();
      const validIdCount = (updatedProfile.credentials || []).filter((credential) => credential.type === 'VALID_ID').length;
      setIdUploadFiles({ first: null, second: null });
      setIdUploadMessage(validIdCount >= 2 ? 'Valid IDs submitted. You can now access your dashboard.' : `Valid ID uploaded. ${2 - validIdCount} more required.`);
    } catch (err) {
      const detail = err.response?.data?.detail || 'Unable to upload valid IDs right now.';
      setIdUploadMessage(detail);
    } finally {
      setIdUploadSaving(false);
    }
  };

  const renderTermsGate = () => (
    <div className="credential-gate">
      <Container>
        <Card className="shadow-sm credential-gate-card terms-gate-card">
          <Card.Body>
            <div className="credential-gate-header">
              <div>
                <div className="gm-eyebrow">Member Terms</div>
                <h2>Review terms and conditions of payment</h2>
                <p>Accept the payment terms before opening your LoanMoto dashboard.</p>
              </div>
              <span className="badge bg-light text-dark">Version {CURRENT_TERMS_VERSION}</span>
            </div>

            {termsMessage && (
              <Alert variant={termsMessage.includes('accepted') ? 'success' : 'info'}>{termsMessage}</Alert>
            )}

            <div className="terms-summary-panel">
              <div>
                <strong>1. Loan Term</strong>
                <p>All loan types shall have a repayment term ranging from one (1) to twelve (12) months, but in no case shall exceed twelve (12) months or one (1) year from the date of loan release.</p>
              </div>
              <div>
                <strong>2. Mode of Repayment</strong>
                <p>Repayment shall be made through monthly installments. The borrower agrees to follow the approved payment schedule without delay.</p>
              </div>
              <div>
                <strong>3. Commencement of Payment</strong>
                <p>The first installment shall begin on the date of loan release, and succeeding payments shall follow a monthly schedule thereafter.</p>
              </div>
              <div>
                <strong>4. Mode of Payment</strong>
                <p>Payments must be made through direct deposit or payment at Yakap at Halik, or submission to the LUPA Treasurer.</p>
                <p>Payments made through any unauthorized channel shall not be considered valid unless acknowledged by the treasurer or authorized personnel.</p>
              </div>
              <div>
                <strong>5. Late Payment Policy</strong>
                <p>Failure to pay on or before the due date shall be considered late payment and may result in:</p>
                <ul>
                  <li>Accumulation of penalties, if applicable and set by the organization.</li>
                  <li>Issuance of formal reminders or notices.</li>
                  <li>Recording of delinquency in the borrower's account.</li>
                </ul>
              </div>
              <div>
                <strong>6. Default and Non-Payment Consequences</strong>
                <p>Continuous failure or refusal to pay obligations may result in:</p>
                <ul>
                  <li>Revocation or suspension of membership privileges.</li>
                  <li>Disqualification of the borrower and/or immediate family members from scholarship programs or financial assistance.</li>
                  <li>Withholding of future loan privileges.</li>
                  <li>Reporting to the organization's governing body for further action.</li>
                </ul>
              </div>
              <div>
                <strong>7. Prepayment</strong>
                <p>Borrowers may fully or partially settle their loan ahead of schedule without penalties, subject to confirmation by the treasurer.</p>
              </div>
              <div>
                <strong>8. Responsibility of the Borrower</strong>
                <p>The borrower is responsible for ensuring timely payments and keeping proof of transactions. Any disputes without proof of payment shall be subject to verification by the organization.</p>
              </div>
              <div>
                <strong>9. Amendments</strong>
                <p>The organization reserves the right to amend these terms and conditions when necessary, with proper notice to all members.</p>
              </div>
            </div>

            <Form onSubmit={acceptTerms}>
              <Form.Check
                id="member-terms-acceptance"
                className="terms-accept-check"
                checked={termsAccepted}
                onChange={(event) => setTermsAccepted(event.target.checked)}
                label="I have read and accept the LoanMoto terms and conditions of payment."
              />

              <div className="credential-gate-actions">
                <Button type="submit" disabled={termsSaving} style={{ backgroundColor: '#9A56BC', borderColor: '#9A56BC' }}>
                  {termsSaving ? 'Accepting...' : 'Accept and Continue'}
                </Button>
                <Button variant="outline-secondary" onClick={handleLogout}>
                  Logout
                </Button>
              </div>
            </Form>
          </Card.Body>
        </Card>
      </Container>
    </div>
  );

  const renderValidIdGate = () => {
    const validIdCount = getValidIdCount();
    return (
      <div className="credential-gate">
        <Container>
          <Card className="shadow-sm credential-gate-card">
            <Card.Body>
              <div className="credential-gate-header">
                <div>
                  <div className="gm-eyebrow">Identity Verification</div>
                  <h2>Submit 2 valid IDs</h2>
                  <p>Before opening your dashboard, upload two valid ID files for GM review.</p>
                </div>
                <span className="badge bg-light text-dark">{validIdCount}/2 uploaded</span>
              </div>

              {idUploadMessage && (
                <Alert variant={idUploadMessage.includes('submitted') ? 'success' : 'info'}>{idUploadMessage}</Alert>
              )}

              <Form onSubmit={uploadValidIds}>
                <Row className="g-3">
                  <Col md={6}>
                    <Form.Group>
                      <Form.Label>Valid ID 1</Form.Label>
                      <Form.Control
                        type="file"
                        accept="image/*,.pdf"
                        onChange={(e) => setIdUploadFiles((current) => ({ ...current, first: e.target.files?.[0] || null }))}
                      />
                    </Form.Group>
                  </Col>
                  <Col md={6}>
                    <Form.Group>
                      <Form.Label>Valid ID 2</Form.Label>
                      <Form.Control
                        type="file"
                        accept="image/*,.pdf"
                        onChange={(e) => setIdUploadFiles((current) => ({ ...current, second: e.target.files?.[0] || null }))}
                      />
                    </Form.Group>
                  </Col>
                </Row>

                <div className="credential-gate-actions">
                  <Button type="submit" disabled={idUploadSaving} style={{ backgroundColor: '#9A56BC', borderColor: '#9A56BC' }}>
                    {idUploadSaving ? 'Uploading...' : 'Submit Valid IDs'}
                  </Button>
                  <Button
                    variant="outline-warning"
                    onClick={() => {
                      sessionStorage.setItem('idGateBypassed', 'true');
                      setIdGateBypassed(true);
                    }}
                  >
                    Bypass for Testing
                  </Button>
                  <Button variant="outline-secondary" onClick={handleLogout}>
                    Logout
                  </Button>
                </div>
              </Form>
            </Card.Body>
          </Card>
        </Container>
      </div>
    );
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
      const refreshedUser = usersRes.data.find((user) => user.id === userId);
      if (refreshedUser && selectedBorrower?.id === userId) {
        setSelectedBorrower(refreshedUser);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const confirmApproveSelectedUser = async () => {
    if (!selectedBorrower) return;
    setUserApprovalSaving(true);
    await approveUser(selectedBorrower.id);
    setUserApprovalSaving(false);
    setShowUserApproveConfirmModal(false);
  };

  const getApiErrorMessage = (err, fallback) => {
    const data = err.response?.data;
    if (!data) return fallback;
    if (typeof data === 'string') return data;
    if (Array.isArray(data)) return data.join(' ');
    if (typeof data === 'object') {
      const messages = [];
      Object.entries(data).forEach(([field, value]) => {
        if (Array.isArray(value)) {
          messages.push(`${field}: ${value.join(' ')}`);
        } else if (typeof value === 'string') {
          messages.push(`${field}: ${value}`);
        }
      });
      return messages.length ? messages.join(' ') : fallback;
    }
    return fallback;
  };

  const openInstallmentPaymentConfirm = (paymentDetails) => {
    setPendingInstallmentPayment(paymentDetails);
    setShowPaymentConfirmModal(true);
  };

  const confirmInstallmentPayment = async () => {
    if (!pendingInstallmentPayment) return;
    setPaymentConfirmSaving(true);
    const auth = { auth: { username, password } };
    try {
      const response = await axios.post(
        `http://localhost:8000/api/loans/${pendingInstallmentPayment.applicationId}/payment/`,
        { amount_paid: pendingInstallmentPayment.totalAfterPayment.toFixed(2) },
        auth
      );
      try {
        const [usersRes, loansRes, analyticsRes] = await Promise.all([
          axios.get('http://localhost:8000/api/accounts/users/', auth),
          axios.get('http://localhost:8000/api/loans/', auth),
          axios.get('http://localhost:8000/api/analytics/dashboard/', auth),
        ]);
        setUsers(usersRes.data);
        setLoans(loansRes.data);
        if (selectedBorrower) {
          const refreshedBorrower = usersRes.data.find((user) => user.id === selectedBorrower.id);
          if (refreshedBorrower) setSelectedBorrower(refreshedBorrower);
        }
        if (analyticsRes?.data) setAnalyticsSummary(analyticsRes.data);
      } catch (refreshError) {
        console.error('Failed to refresh dashboard data after payment update', refreshError);
      }
      setApplicationPayments({
        ...applicationPayments,
        [pendingInstallmentPayment.applicationId]: pendingInstallmentPayment.totalAfterPayment,
      });
      setEditingPayment(false);
      setTempAmountPaid(0);
      setSelectedApplication(response.data);
      setShowPaymentConfirmModal(false);
      setPendingInstallmentPayment(null);
    } catch (err) {
      alert('Error saving payment: ' + getApiErrorMessage(err, err.message));
    } finally {
      setPaymentConfirmSaving(false);
    }
  };

  const refreshUsers = async () => {
    const usersRes = await axios.get('http://localhost:8000/api/accounts/users/', { auth: { username, password } });
    setUsers(usersRes.data);
  };

  const openCreateAccountModal = () => {
    setAccountModalMode('create');
    setEditingAccountId(null);
    setAccountForm(emptyAccountForm);
    setAccountFormMessage('');
    setShowAccountModal(true);
  };

  const openEditAccountModal = (user) => {
    setAccountModalMode('edit');
    setEditingAccountId(user.id);
    setAccountForm({
      username: user.username || '',
      email: user.email || '',
      phone_number: user.phone_number || '',
      role: user.role || 'MEMBER',
      password: '',
    });
    setAccountFormMessage('');
    setShowAccountModal(true);
  };

  const closeAccountModal = () => {
    setShowAccountModal(false);
    setShowCreateAccountConfirmModal(false);
    setAccountFormMessage('');
    setEditingAccountId(null);
    setAccountForm(emptyAccountForm);
  };

  const buildAccountPayload = () => {
    const payload = {
      username: accountForm.username.trim(),
      email: accountForm.email.trim(),
      phone_number: accountForm.phone_number.trim(),
      role: accountForm.role,
    };

    if (accountModalMode === 'create') {
      payload.verification_status = 'APPROVED';
      payload.is_active = true;
    }

    if (accountForm.password) {
      payload.password = accountForm.password;
    }

    return payload;
  };

  const submitAccountSave = async (payload) => {
    setAccountSaving(true);
    setAccountFormMessage('');

    try {
      if (accountModalMode === 'create') {
        await axios.post('http://localhost:8000/api/accounts/users/', payload, { auth: { username, password } });
      } else {
        await axios.patch(`http://localhost:8000/api/accounts/users/${editingAccountId}/`, payload, { auth: { username, password } });
      }
      await refreshUsers();
      setAccountTab('OTHERS');
      closeAccountModal();
    } catch (err) {
      setAccountFormMessage(getApiErrorMessage(err, 'Unable to save this user.'));
      setShowCreateAccountConfirmModal(false);
    } finally {
      setAccountSaving(false);
    }
  };

  const saveAccount = async (event) => {
    event.preventDefault();
    setAccountFormMessage('');
    if (accountModalMode === 'create') {
      setShowCreateAccountConfirmModal(true);
      return;
    }
    await submitAccountSave(buildAccountPayload());
  };

  const confirmCreateAccount = async () => {
    await submitAccountSave(buildAccountPayload());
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
      const refreshedApplication = appsRes.data.find((app) => app.id === appId);
      if (selectedApplication?.id === appId && refreshedApplication) {
        setSelectedApplication(refreshedApplication);
      }
      return refreshedApplication;
    } catch (err) {
      console.error(err);
      return null;
    }
  };

  const confirmApproveSelectedApplication = async () => {
    if (!selectedApplication) return;
    setApprovalSaving(true);
    const approvedApplication = await approveLoan(selectedApplication.id);
    setApprovalSaving(false);
    if (approvedApplication) {
      setShowApproveConfirmModal(false);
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
      const refreshedApplication = appsRes.data.find((app) => app.id === appId);
      if (selectedApplication?.id === appId && refreshedApplication) {
        setSelectedApplication(refreshedApplication);
      }
      return refreshedApplication;
    } catch (err) {
      console.error(err);
      return null;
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
      if (!matchesReportUserFilter(app)) return false;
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

  const getApprovalDecisionSummaryRows = () => {
    const loanApps = getFilteredLoanApplications();
    const groups = ['APPROVED', 'PENDING', 'REJECTED'].map((status) => {
      const statusApps = loanApps.filter((app) => String(app.status || '').toUpperCase() === status);
      const requestedVolume = statusApps.reduce((sum, app) => sum + parseFloat(app.amount_requested || 0), 0);
      const riskCounts = statusApps.reduce((counts, app) => {
        const riskScore = getRiskScore(app);
        const label = getRiskLabel(riskScore, app.credit_rating);
        const normalized = String(label || '').toLowerCase();
        if (normalized.includes('high')) counts.high += 1;
        else if (normalized.includes('medium')) counts.medium += 1;
        else if (normalized.includes('low')) counts.low += 1;
        else counts.unscored += 1;
        return counts;
      }, { low: 0, medium: 0, high: 0, unscored: 0 });

      return [
        status === 'APPROVED' ? 'Approved' : status === 'REJECTED' ? 'Rejected' : 'Pending Review',
        statusApps.length,
        `PHP ${requestedVolume.toFixed(2)}`,
        `PHP ${(statusApps.length > 0 ? requestedVolume / statusApps.length : 0).toFixed(2)}`,
        riskCounts.low,
        riskCounts.medium,
        riskCounts.high,
        riskCounts.unscored,
      ];
    });

    return groups;
  };

  const getReportPreviewRows = (report) => {
    const periodLabel = reportStartDate || reportEndDate ? `${reportStartDate || 'Start'} – ${reportEndDate || 'End'}` : 'All dates';
    const selectedReportUser = getReportSelectedUser();
    const userFilterLabel = reportUserFilterMode === 'all' || !reportUserFilterId
      ? 'All users'
      : `${reportUserFilterMode === 'include' ? 'Including' : 'Excluding'} ${selectedReportUser?.username || `User #${reportUserFilterId}`}`;
    switch (report?.type) {
      case 'Loan': {
        const summary = getLoanReportSummary();
        return [
          ['Preview Period', periodLabel],
          ['User Filter', userFilterLabel],
          ['Loan Count', summary.count],
          ['Total Volume', summary.totalVolume],
          ['Average Amount', summary.averageAmount],
        ];
      }
      case 'Approval': {
        const loanApps = getFilteredLoanApplications();
        const approvedApplications = loanApps.filter((app) => app.status === 'APPROVED').length;
        const pendingApplications = loanApps.filter((app) => app.status === 'PENDING').length;
        const approvalRate = loanApps.length > 0 ? `${Math.round((approvedApplications / loanApps.length) * 100)}%` : '0%';
        return [
          ['Preview Period', periodLabel],
          ['User Filter', userFilterLabel],
          ['Approvals', approvedApplications],
          ['Pending', pendingApplications],
          ['Approval Rate', approvalRate],
        ];
      }
      case 'User Activity': {
        const userActivityCount = getFilteredUserActivityLogs().length;
        return [
          ['Preview Period', periodLabel],
          ['User Filter', userFilterLabel],
          ['Active Users', users.filter((user) => user.is_active).length],
          ['Activity Events', userActivityCount],
          ['Registered Users', users.length],
        ];
      }
      default: {
        const systemLogCount = getFilteredSystemActivityLogs().length;
        return [
          ['Preview Period', periodLabel],
          ['User Filter', userFilterLabel],
          ['Entries', systemLogCount],
          ['Notes', 'Filtered operational audit activity included.'],
        ];
      }
    }
  };

  const isWithinReportRange = (dateValue) => {
    if (!reportStartDate && !reportEndDate) return true;
    if (!dateValue) return false;
    const itemDate = new Date(dateValue);
    if (Number.isNaN(itemDate.getTime())) return false;
    const start = reportStartDate ? new Date(reportStartDate) : null;
    const end = reportEndDate ? new Date(reportEndDate) : null;
    if (start && itemDate < start) return false;
    if (end) {
      end.setHours(23, 59, 59, 999);
      if (itemDate > end) return false;
    }
    return true;
  };

  const normalizeReportUserText = (value) => String(value || '').trim().toLowerCase();

  const getReportSelectedUser = () => users.find((user) => String(user.id) === String(reportUserFilterId));

  const matchesReportUserFilter = (record) => {
    if (reportUserFilterMode === 'all' || !reportUserFilterId) return true;
    const selectedUser = getReportSelectedUser();
    const selectedValues = [
      selectedUser?.id,
      selectedUser?.username,
      selectedUser?.email,
      selectedUser?.phone_number,
    ].map(normalizeReportUserText).filter(Boolean);
    const recordValues = [
      record?.member_id,
      record?.user_id,
      record?.user?.id,
      record?.member?.id,
      record?.username,
      record?.user,
      record?.member,
      record?.email,
      record?.phone_number,
    ].map(normalizeReportUserText).filter(Boolean);
    const isMatch = selectedValues.some((value) => recordValues.includes(value));
    return reportUserFilterMode === 'include' ? isMatch : !isMatch;
  };

  const getReportLogCategory = (log) => String(log.category || log.type || log.action_type || log.action || '').toUpperCase();

  const isUserActivityLog = (log) => {
    const category = getReportLogCategory(log);
    return category.includes('LOGIN') || category.includes('LOGOUT') || category.includes('PROFILE');
  };

  const isSystemActivityLog = (log) => {
    const category = getReportLogCategory(log);
    return !isUserActivityLog(log) && (
      category.includes('SYSTEM')
      || category.includes('AUDIT')
      || category.includes('LOAN')
      || category.includes('PAYMENT')
      || category.includes('USER')
      || category.includes('TERMS')
      || !category
    );
  };

  const getFilteredUserActivityLogs = () => auditLogs.filter((log) => (
    isWithinReportRange(log.timestamp) && isUserActivityLog(log) && matchesReportUserFilter(log)
  ));

  const getFilteredSystemActivityLogs = () => auditLogs.filter((log) => (
    isWithinReportRange(log.timestamp) && isSystemActivityLog(log) && matchesReportUserFilter(log)
  ));

  const getReportDetailColumns = (report) => {
    if (report?.id === 'overdue-loans') {
      return ['Loan ID', 'Borrower', 'Principal', 'Remaining Balance', 'Status', 'Monthly Due', 'Approved Date'];
    }
    if (report?.type === 'Loan') {
      return ['Application ID', 'Borrower', 'Amount', 'Loan Type', 'Credit Score', 'Risk Level', 'Status', 'Submitted', 'Purpose'];
    }
    if (report?.type === 'Approval') {
      return ['Decision Group', 'Applications', 'Requested Volume', 'Average Amount', 'Low Risk', 'Medium Risk', 'High Risk', 'Unscored'];
    }
    if (report?.type === 'User Activity') {
      return ['Log ID', 'User', 'Role', 'Action', 'Model', 'Object ID', 'Timestamp'];
    }
    return ['Log ID', 'User', 'Action', 'Model', 'Object ID', 'Old Value', 'New Value', 'Timestamp'];
  };

  const getReportDetailRows = (report) => {
    if (report?.id === 'overdue-loans') {
      return loans
        .filter((loan) => loan.status === 'DEFAULTED')
        .map((loan) => [
          loan.id || 'N/A',
          loan.application?.member || loan.application?.user || loan.application?.username || 'Unknown',
          `PHP ${parseFloat(loan.principal || 0).toFixed(2)}`,
          `PHP ${parseFloat(loan.remaining_balance || 0).toFixed(2)}`,
          loan.status || 'N/A',
          `PHP ${parseFloat(loan.monthly_due || 0).toFixed(2)}`,
          loan.approved_at ? new Date(loan.approved_at).toLocaleString() : 'N/A',
        ]);
    }

    if (report?.type === 'Loan') {
      return getFilteredLoanApplications().map((app) => {
        const riskScore = getRiskScore(app);
        return [
          app.id || 'N/A',
          app.user || app.username || 'Unknown',
          `PHP ${parseFloat(app.amount_requested || 0).toFixed(2)}`,
          loanTypeLabels[app.loan_type] || app.loan_type || 'N/A',
          app.credit_score || 'N/A',
          getRiskLabel(riskScore, app.credit_rating),
          app.status || 'N/A',
          app.applied_at ? new Date(app.applied_at).toLocaleString() : 'N/A',
          app.purpose || 'N/A',
        ];
      });
    }

    if (report?.type === 'Approval') {
      return getApprovalDecisionSummaryRows();
    }

    if (report?.type === 'User Activity') {
      return getFilteredUserActivityLogs()
        .map((log) => [
          log.id || 'N/A',
          log.user || log.username || 'N/A',
          log.user_role || log.role || 'Unknown',
          log.action_type || log.action || 'N/A',
          log.model_name || 'N/A',
          log.object_id || 'N/A',
          log.timestamp ? new Date(log.timestamp).toLocaleString() : 'N/A',
        ]);
    }

    return getFilteredSystemActivityLogs()
      .map((log) => [
        log.id || 'N/A',
        log.user || log.username || 'N/A',
        log.action_type || log.action || 'N/A',
        log.model_name || 'N/A',
        log.object_id || 'N/A',
        log.old_value ? JSON.stringify(log.old_value) : 'N/A',
        log.new_value ? JSON.stringify(log.new_value) : 'N/A',
        log.timestamp ? new Date(log.timestamp).toLocaleString() : 'N/A',
      ]);
  };

  const getReportCsvRows = (report) => {
    const previewRows = getReportPreviewRows(report);
    const rows = [['Metric', 'Value'], ...previewRows];
    rows.push([]);
    rows.push(getReportDetailColumns(report));
    getReportDetailRows(report).forEach((row) => rows.push(row));
    if (false && report?.type === 'Loan') {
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

    const formatGMAmount = (value) => `PHP ${parseFloat(value || 0).toFixed(2)}`;
    const getApplicationDocuments = (application) => {
      const docs = application?.documents || application?.attachments || application?.document_urls || application?.files || [];
      return (Array.isArray(docs) ? docs : [docs]).filter(Boolean);
    };
    const getPurposeCategory = (purpose) => {
      const cleaned = String(purpose || 'Unspecified').trim();
      if (!cleaned) return 'Unspecified';
      return cleaned.split(':')[0].trim() || cleaned;
    };

    const renderGMOverview = () => {
      const portfolioValue = parseFloat(totalPortfolioValue || 0);
      const overdueValue = parseFloat(overdueAmount || 0);
      const approvalRate = totalApplications > 0 ? Math.round((approvedApplications / totalApplications) * 100) : 0;
      const riskTotal = highRiskLoans + mediumRiskLoans + lowRiskLoans + noRiskDataLoans || 1;
      const overviewMetrics = [
        { label: 'Pending Approvals', value: pendingApprovals, note: `${totalApplications} total applications`, tone: pendingApprovals > 0 ? 'warning' : 'good', action: () => setActiveSection('loans') },
        { label: 'Active Loans', value: activeLoansCount, note: `${completedLoansCount} completed`, tone: 'primary', action: () => setActiveSection('loans') },
        { label: 'Portfolio Value', value: formatGMAmount(portfolioValue), note: `${approvalRate}% approval rate`, tone: 'primary', action: () => setActiveSection('analytics') },
        { label: 'Defaulted Loans', value: overdueLoans, note: `${formatGMAmount(overdueValue)} at risk`, tone: overdueLoans > 0 ? 'danger' : 'good', action: () => setActiveSection('analytics') },
      ];
      const riskItems = [
        { key: 'HIGH', label: 'High Risk', value: highRiskLoans, color: '#dc2626' },
        { key: 'MEDIUM', label: 'Medium Risk', value: mediumRiskLoans, color: '#f59e0b' },
        { key: 'LOW', label: 'Low Risk', value: lowRiskLoans, color: '#16a34a' },
        { key: 'UNSCORED', label: 'Unscored', value: noRiskDataLoans, color: '#64748b' },
      ];
      const nextReviewItems = recentApplications.slice(0, 5);

      return (
        <div className="gm-overview">
          <Card className="shadow-sm gm-command-card">
            <Card.Body>
              <div className="gm-command-content">
                <div>
                  <div className="gm-eyebrow">GM Command Center</div>
                  <h2>Portfolio decisions at a glance</h2>
                  <p>Review approval pressure, risk exposure, and cash-flow health from one operational view.</p>
                </div>
                <div className="gm-command-actions">
                  <Button onClick={() => setActiveSection('loans')}>Review Loans</Button>
                  <Button variant="outline-secondary" onClick={() => setActiveSection('reports')}>Reports</Button>
                </div>
              </div>
            </Card.Body>
          </Card>

          <div className="gm-metric-grid">
            {overviewMetrics.map((metric) => (
              <button type="button" className={`gm-metric-card ${metric.tone}`} key={metric.label} onClick={metric.action}>
                <span>{metric.label}</span>
                <strong>{metric.value}</strong>
                <small>{metric.note}</small>
              </button>
            ))}
          </div>

          <div className="gm-overview-grid">
            <Card className="shadow-sm gm-panel-card">
              <Card.Header className="gm-panel-header">
                <div>
                  <div className="gm-eyebrow">Approval Queue</div>
                  <h3>Recent Applications</h3>
                </div>
                <Button size="sm" variant="outline-secondary" onClick={() => setActiveSection('loans')}>View All</Button>
              </Card.Header>
              <Card.Body>
                {nextReviewItems.length === 0 ? (
                  <div className="gm-empty-state">No recent loan applications yet.</div>
                ) : (
                  <div className="gm-application-list">
                    {nextReviewItems.map((app) => {
                      const riskScore = getRiskScore(app);
                      const riskLabel = getRiskLabel(riskScore, app.credit_rating);
                      return (
                        <button
                          type="button"
                          className="gm-application-row"
                          key={app.id}
                          onClick={() => {
                            const borrower = users.find((user) => user.id === app.member_id);
                            setSelectedApplication(app);
                            setSelectedBorrower(borrower || { username: app.user || app.username || 'Unknown', id: app.member_id });
                            setShowBorrowerModal(true);
                          }}
                        >
                          <div>
                            <strong>{app.user || app.username || 'Unknown'}</strong>
                            <span>Application #{app.id} - {formatGMAmount(app.amount_requested)}</span>
                          </div>
                          <div className="gm-application-meta">
                            <span className={`badge rounded-pill ${app.status === 'PENDING' ? 'bg-warning text-dark' : app.status === 'APPROVED' ? 'bg-success' : app.status === 'REJECTED' ? 'bg-danger' : 'bg-secondary'}`}>{app.status}</span>
                            <small style={{ color: getRiskColor(riskScore, app.credit_rating) }}>{riskScore == null ? 'Unscored' : riskLabel}</small>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </Card.Body>
            </Card>

            <div className="gm-side-stack">
              <Card className="shadow-sm gm-panel-card">
                <Card.Header className="gm-panel-header">
                  <div>
                    <div className="gm-eyebrow">Risk Mix</div>
                    <h3>Borrower Risk</h3>
                  </div>
                </Card.Header>
                <Card.Body>
                  <div className="gm-risk-list">
                    {riskItems.map((item) => (
                      <button
                        type="button"
                        className="gm-risk-row"
                        key={item.key}
                        onClick={() => {
                          setSelectedRiskCategory(item.key);
                          setShowRiskModal(true);
                        }}
                      >
                        <span>{item.label}</span>
                        <div className="gm-risk-bar">
                          <i style={{ width: `${(item.value / riskTotal) * 100}%`, backgroundColor: item.color }} />
                        </div>
                        <strong>{item.value}</strong>
                      </button>
                    ))}
                  </div>
                </Card.Body>
              </Card>

              <Card className="shadow-sm gm-panel-card">
                <Card.Header className="gm-panel-header">
                  <div>
                    <div className="gm-eyebrow">Forecast</div>
                    <h3>Forecast Cash Flow</h3>
                  </div>
                </Card.Header>
                <Card.Body>
                  <div className="gm-forecast-grid">
                    <div>
                      <span>Expected Monthly Collections</span>
                      <strong>{formatGMAmount(expectedCashFlow)}</strong>
                    </div>
                    <div>
                      <span>6-Month Projection</span>
                      <strong>{formatGMAmount(projectedSixMonthFlow)}</strong>
                    </div>
                    <div>
                      <span>Defaulted Share</span>
                      <strong>{overduePercentage}%</strong>
                    </div>
                  </div>
                  <p className="gm-forecast-note">
                    Forecast cash flow estimates scheduled collections from active loans. It is a planning figure based on current monthly dues, not confirmed cash received.
                  </p>
                </Card.Body>
              </Card>
            </div>
          </div>
        </div>
      );
    };

    const renderLoansSection = () => {
      const formatBorrowerName = (value) => String(value || '').replace(/\s*\((member|Member)\)\s*$/i, '').trim() || 'Unknown';
      const pendingApps = applications.filter(app => app.status === 'PENDING');
      const approvedApps = applications.filter((app) => app.status === 'APPROVED' && !isCompletedLoanApplication(app, applicationPayments));
      const rejectedApps = applications.filter(app => app.status === 'REJECTED');

      // Determine completed by checking payment progress (separate from approved applications)
      const completedApps = applications.filter((app) => isCompletedLoanApplication(app, applicationPayments));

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
        const documentCount = getApplicationDocuments(app).length;
        const searchable = [
          app.id,
          app.user,
          app.username,
          app.amount_requested,
          app.purpose,
          getPurposeCategory(app.purpose),
          `${documentCount} document${documentCount === 1 ? '' : 's'}`,
          app.status,
          app.credit_score,
          app.applied_at,
        ].filter(Boolean).join(' ').toString().toLowerCase();
        return searchable.includes(searchQuery);
      });
      const sortedApplications = [...shownApplications].sort((a, b) => new Date(b.applied_at || 0) - new Date(a.applied_at || 0));
      const groupedApplications = groupLoanApplicationsByBorrower(sortedApplications);
      const getApplicationDisplayStatus = (app) => {
        const isFullyPaid = isCompletedLoanApplication(app, applicationPayments);
        return isFullyPaid ? 'COMPLETED' : app.status;
      };
      const getStatusBadgeVariant = (status) => (
        status === 'PENDING' ? 'bg-warning text-dark'
          : status === 'APPROVED' ? 'bg-success'
            : status === 'COMPLETED' ? 'bg-success'
              : status === 'REJECTED' ? 'bg-danger'
                : 'bg-secondary'
      );
      const summarizeGroup = (apps) => {
        const totalRequested = apps.reduce((sum, app) => sum + parseFloat(app.amount_requested || 0), 0);
        const totalPayable = apps.reduce((sum, app) => sum + calculateLoanSummary(app).totalPayable, 0);
        const documentCount = apps.reduce((sum, app) => sum + getApplicationDocuments(app).length, 0);
        const statusCounts = apps.reduce((counts, app) => {
          const status = getApplicationDisplayStatus(app) || 'UNKNOWN';
          counts[status] = (counts[status] || 0) + 1;
          return counts;
        }, {});
        return { totalRequested, totalPayable, documentCount, statusCounts };
      };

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
                placeholder="Search applications by ID, borrower, amount, purpose, documents, or status"
                value={loanSearch}
                onChange={(e) => setLoanSearch(e.target.value)}
              />
            </Form.Group>
            <Table responsive hover striped className="mb-0 loan-applications-table">
              <thead>
                <tr>
                  <th>Record</th>
                  <th>Borrower / Application</th>
                  <th>Credit & Risk</th>
                  <th>Amount</th>
                  <th>Purpose & Docs</th>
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
                  groupedApplications.map((group) => {
                    const firstApp = group.applications[0];
                    const isExpanded = Boolean(expandedBorrowers[group.borrowerKey]);
                    const borrower = users.find((user) => user.id === firstApp.member_id);
                    const summaryRiskScore = getRiskScore(firstApp);
                    const summaryRiskLabel = getRiskLabel(summaryRiskScore, firstApp.credit_rating);
                    const groupSummary = summarizeGroup(group.applications);
                    const newestApplication = group.applications[0];
                    return (
                      <React.Fragment key={group.borrowerKey}>
                        <tr
                          style={{
                            cursor: 'pointer',
                            background: isExpanded ? 'linear-gradient(90deg, #f4ebff 0%, #efe9ff 100%)' : 'linear-gradient(90deg, #efe7ff 0%, #e8dcff 100%)',
                            borderLeft: '4px solid #8b46c7',
                            boxShadow: isExpanded ? 'inset 0 0 0 1px rgba(154, 86, 188, 0.16)' : 'inset 0 0 0 1px rgba(139, 70, 199, 0.22)',
                            fontWeight: 600,
                            borderBottom: '2px solid #d8c5f5',
                          }}
                          onClick={() => setExpandedBorrowers((prev) => ({ ...prev, [group.borrowerKey]: !prev[group.borrowerKey] }))}
                        >
                          <td>
                            <span className="me-2">{isExpanded ? '▾' : '▸'}</span>
                            {firstApp.id}
                          </td>
                          <td>
                            <div className="loan-borrower-summary">
                              <strong>{formatBorrowerName(group.borrowerName)}</strong>
                              <span>Borrower summary - newest application #{newestApplication.id}</span>
                              <span className="badge bg-purple-subtle text-purple">{group.applications.length} application row{group.applications.length > 1 ? 's' : ''} inside</span>
                            </div>
                          </td>
                          <td>
                            <div className="d-flex flex-column gap-1">
                              <span className="fw-semibold">{firstApp.credit_score || 'TBD'}</span>
                              <span className="small text-muted">{summaryRiskScore == null ? 'TBD' : `${summaryRiskLabel} (${summaryRiskScore})`}</span>
                            </div>
                          </td>
                          <td>₱{calculateLoanSummary(firstApp).totalPayable.toFixed(2)}</td>
                          <td>
                            <div className="loan-purpose-stack">
                              <strong>Grouped applications</strong>
                              <span>{groupSummary.documentCount} supporting document{groupSummary.documentCount === 1 ? '' : 's'}</span>
                            </div>
                          </td>
                          <td className="text-nowrap">{firstApp.applied_at ? new Date(firstApp.applied_at).toLocaleDateString() : '—'}</td>
                          <td>
                            <div className="loan-status-stack">
                              {Object.entries(groupSummary.statusCounts).map(([status, count]) => (
                                <span key={status} className={`badge ${getStatusBadgeVariant(status)}`}>
                                  {count} {status}
                                </span>
                              ))}
                            </div>
                          </td>
                          <td>
                            <div className="d-flex gap-1 flex-wrap">
                              <Button
                                size="sm"
                                variant="outline-primary"
                                style={{ borderColor: '#9A56BC', color: '#9A56BC' }}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelectedApplication(firstApp);
                                  setSelectedBorrower(borrower || { username: group.borrowerName, id: firstApp.member_id });
                                  setShowBorrowerModal(true);
                                }}
                              >
                                View Newest
                              </Button>
                              {!isExpanded && <span className="text-muted small">↳ expand</span>}
                            </div>
                          </td>
                        </tr>
                        {isExpanded && group.applications.map((app) => {
                          const riskScore = getRiskScore(app);
                          const riskLevel = getRiskLabel(riskScore, app.credit_rating);
                          const documentCount = getApplicationDocuments(app).length;
                          return (
                            <tr key={app.id} className="table-light" style={{ borderTop: '2px solid #cdb8ee' }} onClick={() => {
                              const borrowerForApp = users.find((user) => user.id === app.member_id);
                              setSelectedApplication(app);
                              setSelectedBorrower(borrowerForApp || { username: app.user || 'Unknown', id: app.member_id });
                              setShowBorrowerModal(true);
                            }}>
                              <td className="ps-4">↳ {app.id}</td>
                              <td className="ps-4">
                                <div className="loan-borrower-summary application-row">
                                  <strong>Application #{app.id}</strong>
                                  <span>{formatBorrowerName(app.user || app.username)}</span>
                                </div>
                              </td>
                              <td>
                                <div className="d-flex flex-column gap-1">
                                  <span className="fw-semibold">{app.credit_score || 'TBD'}</span>
                                  <span className="small text-muted">{riskScore == null ? 'TBD' : `${riskLevel} (${riskScore})`}</span>
                                </div>
                              </td>
                              <td>₱{parseFloat(app.amount_requested || 0).toFixed(2)}</td>
                              <td>
                                <div className="loan-purpose-stack">
                                  <strong>{getPurposeCategory(app.purpose)}</strong>
                                  <span>{documentCount} supporting document{documentCount === 1 ? '' : 's'}</span>
                                </div>
                              </td>
                              <td className="text-nowrap">{app.applied_at ? new Date(app.applied_at).toLocaleDateString() : '—'}</td>
                              <td>
                                {(() => {
                                  const displayStatus = getApplicationDisplayStatus(app);
                                  return (<span className={`badge ${getStatusBadgeVariant(displayStatus)}`}>{displayStatus}</span>);
                                })()}
                              </td>
                              <td>
                                <div className="d-flex gap-1 flex-wrap">
                                  <Button
                                    size="sm"
                                    variant="outline-primary"
                                    style={{ borderColor: '#9A56BC', color: '#9A56BC' }}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      const borrowerForApp = users.find((user) => user.id === app.member_id);
                                      setSelectedApplication(app);
                                      setSelectedBorrower(borrowerForApp || { username: app.user || 'Unknown', id: app.member_id });
                                      setShowBorrowerModal(true);
                                    }}
                                  >
                                    View
                                  </Button>
                                  {app.status === 'PENDING' ? (
                                    <>
                                      <Button size="sm" style={{ backgroundColor: '#9A56BC', borderColor: '#9A56BC', color: '#ffffff', fontWeight: 800 }} onClick={(e) => { e.stopPropagation(); approveLoan(app.id); }}>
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
                        })}
                      </React.Fragment>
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
      const isAdminRole = (user) => ['GM', 'BOOKKEEPER', 'TREASURER', 'ADMIN', 'ADMINISTRATOR'].includes((user.role || '').toUpperCase());
      const isPendingStatus = (user) => ['PENDING', 'PENDING_VERIFICATION', 'AWAITING_APPROVAL'].includes(normalizeStatus(user));
      const validIdCountForUser = (user) => (user.credentials || []).filter((credential) => credential.type === 'VALID_ID').length;
      const hasAcceptedTermsForUser = (user) => Boolean(user.terms_accepted_at && user.terms_version === CURRENT_TERMS_VERSION);
      const pendingUsers = users.filter(isPendingStatus);
      const memberUsers = users.filter((user) => !isAdminRole(user));
      const staffUsers = users.filter(isAdminRole);
      const membersWithTerms = memberUsers.filter(hasAcceptedTermsForUser).length;
      const membersWithTwoIds = memberUsers.filter((user) => validIdCountForUser(user) >= 2).length;
      const lockedMemberCount = memberUsers.filter((user) => !hasAcceptedTermsForUser(user) || validIdCountForUser(user) < 2).length;
      const selectedAccountUsers = accountTab === 'PENDING'
        ? pendingUsers
        : accountTab === 'MEMBERS'
          ? memberUsers
          : staffUsers;

      const filteredUsers = selectedAccountUsers.filter((user) => {
        const searchText = accountSearch.toLowerCase();
        const status = normalizeStatus(user);
        const matchesSearch = !searchText || `${user.username || ''} ${user.email || ''} ${user.role || ''}`.toLowerCase().includes(searchText);
        const matchesFilter = accountStatusFilter === 'All'
          || (accountStatusFilter === 'Active' && status === 'APPROVED')
          || (accountStatusFilter === 'Pending' && status === 'PENDING')
          || (accountStatusFilter === 'Admin' && isAdminRole(user))
          || (accountStatusFilter === 'Member' && !isAdminRole(user));
        return matchesSearch && matchesFilter;
      });
      const sortedUsers = [...filteredUsers].sort((a, b) => new Date(b.created_at || b.date_joined || 0) - new Date(a.created_at || a.date_joined || 0));
      const accountTabLabel = accountTab === 'PENDING' ? 'pending verifications' : accountTab === 'MEMBERS' ? 'member users' : 'staff users';
      const emptyAccountMessage = selectedAccountUsers.length === 0
        ? `No ${accountTabLabel} available.`
        : `No ${accountTabLabel} match the current search or filter.`;

      return (
        <>
          <Card className="shadow-sm mb-4 admin-summary-card user-management-overview">
            <Card.Body>
              <Row className="gx-3 gy-3">
                <Col md={3}>
                  <Card className="top-summary-card shadow-sm text-center p-3">
                    <div className="summary-label">Managed Users</div>
                    <div className="summary-value">{totalUsers}</div>
                    <div className="summary-note">All system users</div>
                  </Card>
                </Col>
                <Col md={3}>
                  <Card className="top-summary-card shadow-sm text-center p-3">
                    <div className="summary-label">Active Users</div>
                    <div className="summary-value">{activeUsers}</div>
                    <div className="summary-note">Can sign in</div>
                  </Card>
                </Col>
                <Col md={3}>
                  <Card className="top-summary-card shadow-sm text-center p-3">
                    <div className="summary-label">Members Ready</div>
                    <div className="summary-value">{membersWithTerms}/{memberCount}</div>
                    <div className="summary-note">Terms accepted</div>
                  </Card>
                </Col>
                <Col md={3}>
                  <Card className="top-summary-card shadow-sm text-center p-3">
                    <div className="summary-label">ID Complete</div>
                    <div className="summary-value">{membersWithTwoIds}/{memberCount}</div>
                    <div className="summary-note">{lockedMemberCount} need setup</div>
                  </Card>
                </Col>
              </Row>
            </Card.Body>
          </Card>

          <Card className="shadow-sm user-management-card">
            <Card.Header className="d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center gap-3">
              <div>
                <div className="gm-eyebrow">Administration</div>
                <h3 className="mb-1">User Management</h3>
                <div className="text-muted">Create users, review member onboarding, and manage staff access.</div>
              </div>
              <Button size="sm" variant="outline-primary" style={{ borderColor: '#9A56BC', color: '#9A56BC' }} onClick={openCreateAccountModal}>
                + Add User
              </Button>
            </Card.Header>
            <Card.Body>
              <Nav fill variant="tabs" activeKey={accountTab} onSelect={(selectedKey) => setAccountTab(selectedKey || 'PENDING')} className="mb-3 user-management-tabs">
                <Nav.Item>
                  <Nav.Link eventKey="PENDING">Pending Verification ({pendingUsers.length})</Nav.Link>
                </Nav.Item>
                <Nav.Item>
                  <Nav.Link eventKey="MEMBERS">Member Users ({memberUsers.length})</Nav.Link>
                </Nav.Item>
                <Nav.Item>
                  <Nav.Link eventKey="STAFF">Staff Access ({staffUsers.length})</Nav.Link>
                </Nav.Item>
              </Nav>
              <Row className="align-items-center mb-4 gx-3 gy-2 admin-action-bar">
                <Col md={accountTab === 'PENDING' ? 9 : 5}>
                  <InputGroup className="account-search-input">
                    <Form.Control
                      type="text"
                      placeholder="Search by name, email, or role"
                      value={accountSearch}
                      onChange={(e) => setAccountSearch(e.target.value)}
                    />
                  </InputGroup>
                </Col>
                {accountTab !== 'PENDING' && (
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

              <div className="user-management-guidance">
                <div>
                  <strong>{sortedUsers.length}</strong>
                  <span>{accountTabLabel} shown</span>
                </div>
                <p>Open a profile to review member details, valid IDs, and terms status before approving verification.</p>
              </div>

              <div className="user-management-table-wrap">
                <Table hover className="mb-0 admin-accounts-table user-management-table">
                  <colgroup>
                    <col className="user-col" />
                    <col className="role-col" />
                    <col className="email-col" />
                    <col className="status-col" />
                    <col className="setup-col" />
                    <col className="login-col" />
                    <col className="actions-col" />
                  </colgroup>
                  <thead>
                    <tr>
                      <th>User</th>
                      <th>Role</th>
                      <th>Email</th>
                      <th>Account Status</th>
                      <th>Member Setup</th>
                      <th>Last Login</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                  {sortedUsers.length === 0 ? (
                    <tr>
                      <td colSpan="7" className="text-center text-muted py-4">
                        {emptyAccountMessage}
                      </td>
                    </tr>
                  ) : (
                    sortedUsers.map((user) => {
                      const status = (user.verification_status || user.status || (user.is_active ? 'APPROVED' : 'PENDING') || 'Unknown').toString().toUpperCase();
                      const isPending = ['PENDING', 'PENDING_VERIFICATION', 'AWAITING_APPROVAL'].includes(status);
                      const userIsMember = !isAdminRole(user);
                      const validIdCount = validIdCountForUser(user);
                      const termsAccepted = hasAcceptedTermsForUser(user);
                      return (
                        <tr key={user.id} className={isPending ? 'needs-review' : ''}>
                          <td>
                            <div className="user-management-identity">
                              <strong>{user.username || 'Unknown'}</strong>
                              <span>{user.phone_number || 'No phone on file'}</span>
                              <small>ID #{user.id}</small>
                            </div>
                          </td>
                          <td>
                            <span className={`user-role-pill ${userIsMember ? 'member' : 'staff'}`}>
                              {user.role || 'Member'}
                            </span>
                          </td>
                          <td>{user.email || '—'}</td>
                          <td>
                            <span className={`badge rounded-pill status-badge ${status === 'PENDING' ? 'bg-warning text-dark' : status === 'APPROVED' || status === 'VERIFIED' ? 'bg-success' : 'bg-secondary'}`}>
                              {status}
                            </span>
                            <div className="user-management-state">{user.is_active ? 'Active login' : 'Login disabled'}</div>
                          </td>
                          <td>
                            {userIsMember ? (
                              <div className="user-management-setup">
                                <span className={termsAccepted ? 'complete' : 'pending'}>{termsAccepted ? 'Terms accepted' : 'Terms needed'}</span>
                                <span className={validIdCount >= 2 ? 'complete' : 'pending'}>{validIdCount}/2 valid IDs</span>
                              </div>
                            ) : (
                              <span className="text-muted">Staff account</span>
                            )}
                          </td>
                          <td>{user.last_login ? new Date(user.last_login).toLocaleDateString() : '—'}</td>
                          <td>
                            <div className="user-management-actions">
                              <Button
                                size="sm"
                                variant="outline-primary"
                                style={{ borderColor: '#9A56BC', color: '#9A56BC' }}
                                onClick={() => {
                                  setSelectedBorrower(user);
                                  setShowBorrowerModal(true);
                                }}
                              >
                                Review
                              </Button>
                              {false && isPending ? (
                                <Button size="sm" style={{ backgroundColor: '#9A56BC', borderColor: '#9A56BC' }} onClick={() => approveUser(user.id)}>
                                  Approve
                                </Button>
                              ) : (
                                <span className="text-muted">—</span>
                              )}
                              <Button size="sm" variant="outline-secondary" onClick={() => openEditAccountModal(user)}>
                                Edit
                              </Button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                  </tbody>
                </Table>
              </div>
            </Card.Body>
          </Card>

          <div className="d-flex justify-content-between align-items-center mt-3">
            <div className="text-muted">Showing {filteredUsers.length} of {selectedAccountUsers.length} {accountTabLabel}</div>
          </div>

          <Modal show={showAccountModal} onHide={closeAccountModal} centered size="lg" className="account-user-modal">
            <Form onSubmit={saveAccount}>
              <Modal.Header closeButton>
                <Modal.Title>{accountModalMode === 'create' ? 'Create Managed User' : 'Edit Managed User'}</Modal.Title>
              </Modal.Header>
              <Modal.Body>
                {accountFormMessage && <Alert variant="danger">{accountFormMessage}</Alert>}
                <Row className="g-3">
                  <Col md={6}>
                    <Form.Group>
                      <Form.Label>Username</Form.Label>
                      <Form.Control
                        value={accountForm.username}
                        onChange={(e) => setAccountForm({ ...accountForm, username: e.target.value })}
                        placeholder="e.g. juan.delacruz"
                        required
                      />
                    </Form.Group>
                  </Col>
                  <Col md={6}>
                    <Form.Group>
                      <Form.Label>Email</Form.Label>
                      <Form.Control
                        type="email"
                        value={accountForm.email}
                        onChange={(e) => setAccountForm({ ...accountForm, email: e.target.value })}
                        placeholder="e.g. juan@example.com"
                      />
                    </Form.Group>
                  </Col>
                  <Col md={6}>
                    <Form.Group>
                      <Form.Label>Phone Number</Form.Label>
                      <Form.Control
                        value={accountForm.phone_number}
                        onChange={(e) => setAccountForm({ ...accountForm, phone_number: e.target.value })}
                        placeholder="e.g. 09171234567"
                      />
                    </Form.Group>
                  </Col>
                  <Col md={6}>
                    <Form.Group>
                      <Form.Label>Role</Form.Label>
                      <Form.Select value={accountForm.role} onChange={(e) => setAccountForm({ ...accountForm, role: e.target.value })}>
                        <option value="MEMBER">Member</option>
                        <option value="BOOKKEEPER">Bookkeeper</option>
                        <option value="TREASURER">Treasurer</option>
                        <option value="GM">General Manager</option>
                      </Form.Select>
                    </Form.Group>
                  </Col>
                  <Col md={6}>
                    <Form.Group>
                      <Form.Label>{accountModalMode === 'create' ? 'Password' : 'New Password'}</Form.Label>
                      <Form.Control
                        type="password"
                        value={accountForm.password}
                        onChange={(e) => setAccountForm({ ...accountForm, password: e.target.value })}
                        required={accountModalMode === 'create'}
                        placeholder={accountModalMode === 'create' ? 'Minimum 8 characters' : 'Leave blank to keep current password'}
                      />
                    </Form.Group>
                  </Col>
                </Row>
              </Modal.Body>
              <Modal.Footer>
                <Button variant="secondary" onClick={closeAccountModal} disabled={accountSaving}>
                  Cancel
                </Button>
                <Button type="submit" disabled={accountSaving} style={{ backgroundColor: '#9A56BC', borderColor: '#9A56BC' }}>
                  {accountSaving ? 'Saving...' : accountModalMode === 'create' ? 'Create User' : 'Save Changes'}
                </Button>
              </Modal.Footer>
            </Form>
          </Modal>
          <Modal
            show={showCreateAccountConfirmModal}
            onHide={() => !accountSaving && setShowCreateAccountConfirmModal(false)}
            centered
            className="gm-approval-confirm-modal"
          >
            <Modal.Header closeButton={!accountSaving}>
              <Modal.Title>Confirm New User</Modal.Title>
            </Modal.Header>
            <Modal.Body>
              <Alert variant="warning">
                Are you sure you want to create this account? The user will be active and approved immediately.
              </Alert>
              <div className="approval-confirm-summary">
                <div>
                  <span>Username</span>
                  <strong>{accountForm.username.trim() || 'N/A'}</strong>
                </div>
                <div>
                  <span>Role</span>
                  <strong>{accountForm.role || 'MEMBER'}</strong>
                </div>
                <div>
                  <span>Email</span>
                  <strong>{accountForm.email.trim() || 'Not provided'}</strong>
                </div>
                <div>
                  <span>Phone</span>
                  <strong>{accountForm.phone_number.trim() || 'Not provided'}</strong>
                </div>
                <div>
                  <span>Status</span>
                  <strong>Active</strong>
                </div>
                <div>
                  <span>Verification</span>
                  <strong>Approved</strong>
                </div>
              </div>
            </Modal.Body>
            <Modal.Footer>
              <Button variant="outline-secondary" disabled={accountSaving} onClick={() => setShowCreateAccountConfirmModal(false)}>
                Review Again
              </Button>
              <Button
                variant="primary"
                disabled={accountSaving}
                onClick={confirmCreateAccount}
                style={{ backgroundColor: '#9A56BC', borderColor: '#9A56BC' }}
              >
                {accountSaving ? 'Creating...' : 'Confirm Create User'}
              </Button>
            </Modal.Footer>
          </Modal>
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

    void renderSystemLogsSection;

    const renderReportsSection = () => {
      const filteredSystemActivityLogs = getFilteredSystemActivityLogs();
      const filteredUserActivityLogs = getFilteredUserActivityLogs();
      const systemLogCount = filteredSystemActivityLogs.length;
      const userActivityCount = filteredUserActivityLogs.length;
      const defaultedLoans = loans.filter((loan) => loan.status === 'DEFAULTED');
      const periodLabel = reportStartDate || reportEndDate ? `${reportStartDate || 'Start'} to ${reportEndDate || 'End'}` : 'All dates';
      const reportUserFilterLabel = reportUserFilterMode === 'all' || !reportUserFilterId
        ? 'All users'
        : `${reportUserFilterMode === 'include' ? 'Including' : 'Excluding'} ${getReportSelectedUser()?.username || `User #${reportUserFilterId}`}`;
      const filteredReportApplications = getFilteredLoanApplications();
      const filteredApprovedApplications = filteredReportApplications.filter((app) => app.status === 'APPROVED').length;
      const filteredPendingApplications = filteredReportApplications.filter((app) => app.status === 'PENDING').length;
      const filteredRejectedApplications = filteredReportApplications.filter((app) => app.status === 'REJECTED').length;
      const reportCatalog = [
        {
          id: 'loan-applications',
          name: 'Loan Application Report',
          type: 'Loan',
          description: 'Applications, borrower risk, requested amount, and submitted purpose.',
          count: filteredReportApplications.length,
          format: 'CSV',
          generatedBy: 'GM Board',
          date: new Date().toLocaleString(),
        },
        {
          id: 'approval-summary',
          name: 'Decision Summary Report',
          type: 'Approval',
          description: 'Decision-level totals by status, requested volume, average amount, and risk mix.',
          count: 3,
          format: 'CSV',
          generatedBy: 'GM Board',
          date: new Date().toLocaleString(),
        },
        {
          id: 'user-activity',
          name: 'User Activity Report',
          type: 'User Activity',
          description: 'Login, logout, and profile-related activity from audit history.',
          count: userActivityCount,
          format: 'CSV',
          generatedBy: 'GM Board',
          date: new Date().toLocaleString(),
        },
        {
          id: 'system-activity',
          name: 'System Activity Report',
          type: 'System',
          description: 'System and audit events for operational review.',
          count: systemLogCount,
          format: 'CSV',
          generatedBy: 'GM Board',
          date: new Date().toLocaleString(),
        },
        {
          id: 'overdue-loans',
          name: 'Overdue Loans Report',
          type: 'Loan',
          description: 'Defaulted loans and exposed principal for follow-up.',
          count: defaultedLoans.length,
          format: 'CSV',
          generatedBy: 'GM Board',
          date: new Date().toLocaleString(),
        },
      ];
      const filteredReports = reportCatalog;
      const filteredLoanApplications = selectedReport?.type === 'Loan' ? getFilteredLoanApplications() : [];
      const loanSummary = selectedReport?.type === 'Loan' ? getLoanReportSummary() : null;
      const reportPreviewItems = selectedReport ? (() => {
        if (selectedReport.type === 'Loan') {
          return [
            { label: 'Preview Period', value: periodLabel },
            { label: 'Loan Count', value: loanSummary?.count ?? 0 },
            { label: 'Total Volume', value: loanSummary?.totalVolume ?? 'PHP 0.00' },
            { label: 'Average Amount', value: loanSummary?.averageAmount ?? 'PHP 0.00' },
          ];
        }
        if (selectedReport.type === 'Approval') {
          const approvalRate = filteredReportApplications.length > 0 ? `${Math.round((filteredApprovedApplications / filteredReportApplications.length) * 100)}%` : '0%';
          return [
            { label: 'Preview Period', value: periodLabel },
            { label: 'User Filter', value: reportUserFilterLabel },
            { label: 'Approved', value: filteredApprovedApplications },
            { label: 'Pending', value: filteredPendingApplications },
            { label: 'Approval Rate', value: approvalRate },
          ];
        }
        if (selectedReport.type === 'User Activity') {
          return [
            { label: 'Preview Period', value: periodLabel },
            { label: 'User Filter', value: reportUserFilterLabel },
            { label: 'Active Users', value: users.filter((user) => user.is_active).length },
            { label: 'Activity Events', value: userActivityCount },
            { label: 'Registered Users', value: users.length },
          ];
        }
        return [
          { label: 'Preview Period', value: periodLabel },
          { label: 'User Filter', value: reportUserFilterLabel },
          { label: 'System Events', value: systemLogCount },
          { label: 'Audit Logs', value: filteredSystemActivityLogs.filter((log) => getReportLogCategory(log).includes('AUDIT')).length },
          { label: 'Operational Logs', value: filteredSystemActivityLogs.filter((log) => !getReportLogCategory(log).includes('AUDIT')).length },
        ];
      })() : [];
      const reportDetailColumns = selectedReport ? getReportDetailColumns(selectedReport) : [];
      const reportDetailRows = selectedReport ? getReportDetailRows(selectedReport) : [];
      const reportStats = [
        { label: 'Loan Reports', value: filteredReportApplications.length, note: 'Filtered application records' },
        { label: 'Decision Summary', value: filteredApprovedApplications + filteredPendingApplications + filteredRejectedApplications, note: 'Filtered decisions' },
        { label: 'User Activity', value: userActivityCount, note: 'Audit events' },
        { label: 'System Reports', value: systemLogCount, note: 'System events' },
      ];

      return (
        <div className="reports-workspace">
          <Card className="shadow-sm reports-hero-card">
            <Card.Body>
              <div className="reports-hero-content">
                <div>
                  <div className="gm-eyebrow">Reports</div>
                  <h2>Generate operational snapshots</h2>
                  <p>Preview filtered report data, then download the current view as a CSV file.</p>
                </div>
                <div className="reports-filter-panel">
                  <Form.Group controlId="reportStartDate">
                    <Form.Label>Start</Form.Label>
                    <Form.Control type="date" value={reportStartDate} onChange={(e) => setReportStartDate(e.target.value)} />
                  </Form.Group>
                  <Form.Group controlId="reportEndDate">
                    <Form.Label>End</Form.Label>
                    <Form.Control type="date" value={reportEndDate} onChange={(e) => setReportEndDate(e.target.value)} />
                  </Form.Group>
                  <Form.Group controlId="reportUserFilterMode">
                    <Form.Label>User Filter</Form.Label>
                    <Form.Select value={reportUserFilterMode} onChange={(e) => setReportUserFilterMode(e.target.value)}>
                      <option value="all">All users</option>
                      <option value="include">Include user</option>
                      <option value="exclude">Exclude user</option>
                    </Form.Select>
                  </Form.Group>
                  <Form.Group controlId="reportUserFilterId">
                    <Form.Label>User</Form.Label>
                    <Form.Select
                      value={reportUserFilterId}
                      onChange={(e) => setReportUserFilterId(e.target.value)}
                      disabled={reportUserFilterMode === 'all'}
                    >
                      <option value="">Select user</option>
                      {users.map((user) => (
                        <option key={user.id} value={user.id}>
                          {user.username || user.email || `User #${user.id}`}
                        </option>
                      ))}
                    </Form.Select>
                  </Form.Group>
                  <Button
                    variant="outline-secondary"
                    onClick={() => {
                      setReportStartDate('');
                      setReportEndDate('');
                      setReportUserFilterMode('all');
                      setReportUserFilterId('');
                    }}
                  >
                    Clear
                  </Button>
                </div>
              </div>
            </Card.Body>
          </Card>

          <div className="reports-stat-grid">
            {reportStats.map((stat) => (
              <div className="reports-stat-tile" key={stat.label}>
                <span>{stat.label}</span>
                <strong>{stat.value}</strong>
                <small>{stat.note}</small>
              </div>
            ))}
          </div>

          <Card className="shadow-sm reports-list-card">
            <Card.Header className="reports-card-header">
              <div>
                <div className="gm-eyebrow">Available Reports</div>
                <h3>Report Library</h3>
                <p>{periodLabel} · {reportUserFilterLabel}</p>
              </div>
              <span className="badge bg-secondary">{filteredReports.length} available</span>
            </Card.Header>
            <Card.Body>
              {filteredReports.length === 0 ? (
                <div className="gm-empty-state">No reports match the selected date range.</div>
              ) : (
                <div className="reports-list">
                  {filteredReports.map((report) => (
                    <button
                      type="button"
                      className="reports-list-item"
                      key={report.id}
                      onClick={() => {
                        setSelectedReport(report);
                        setShowReportModal(true);
                      }}
                    >
                      <div>
                        <strong>{report.name}</strong>
                        <span>{report.description}</span>
                      </div>
                      <div className="reports-list-meta">
                        <span className="badge rounded-pill bg-light text-dark">{report.type}</span>
                        <small>{report.count} records</small>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </Card.Body>
          </Card>

          <Modal show={showReportModal} onHide={() => { setShowReportModal(false); setSelectedReport(null); }} centered size="lg">
            <Modal.Header closeButton>
              <Modal.Title>Report Preview</Modal.Title>
            </Modal.Header>
            <Modal.Body>
              {selectedReport ? (
                <>
                  <div className="reports-preview-heading">
                    <div>
                      <div className="gm-eyebrow">{selectedReport.type}</div>
                      <h3>{selectedReport.name}</h3>
                      <p>{selectedReport.description}</p>
                    </div>
                    <span className="badge rounded-pill bg-light text-dark">{selectedReport.format}</span>
                  </div>
                  <div className="reports-preview-grid">
                    {reportPreviewItems.map((item) => (
                      <div key={item.label}>
                        <span>{item.label}</span>
                        <strong>{item.value}</strong>
                      </div>
                    ))}
                  </div>
                  <div className="fw-semibold mb-2">Detailed Rows</div>
                  <Table responsive hover size="sm" className="mb-3 reports-detail-table">
                    <thead>
                      <tr>
                        {reportDetailColumns.map((column) => (
                          <th key={column}>{column}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {reportDetailRows.length === 0 ? (
                        <tr>
                          <td colSpan={reportDetailColumns.length || 1} className="text-center text-muted py-3">
                            No rows found for the selected date range.
                          </td>
                        </tr>
                      ) : reportDetailRows.slice(0, 25).map((row, rowIndex) => (
                        <tr key={`${selectedReport.id}-row-${rowIndex}`}>
                          {row.map((cell, cellIndex) => (
                            <td key={`${selectedReport.id}-cell-${rowIndex}-${cellIndex}`}>{cell}</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                  {reportDetailRows.length > 25 && (
                    <div className="text-muted small mb-3">Showing first 25 rows in preview. Download CSV for the full report.</div>
                  )}
                  {false && selectedReport.type === 'Loan' && (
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
                                <td>{formatGMAmount(app.amount_requested)}</td>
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
                Download CSV
              </Button>
            </Modal.Footer>
          </Modal>
        </div>
      );
    };

    const renderAnalyticsSection = () => {
      const parseAmount = (value) => parseFloat(value || 0) || 0;
      const isCompletedLoan = (loan) => loan.status === 'COMPLETED' || parseAmount(loan.remaining_balance) <= 0;
      const activeLoans = loans.filter((loan) => loan.status === 'ACTIVE');
      const completedLoans = loans.filter(isCompletedLoan);
      const defaultedLoans = loans.filter((loan) => loan.status === 'DEFAULTED');
      const getOverdueScheduleCount = (loan) => Number(loan.overdue_schedule_count || 0);
      const defaultReadyLoans = loans.filter((loan) => loan.status === 'ACTIVE' && getOverdueScheduleCount(loan) >= 3);
      const totalLoanAmount = loans.reduce((sum, loan) => sum + parseAmount(loan.principal), 0);
      const totalPayableAmount = loans.reduce((sum, loan) => sum + parseAmount(loan.total_payable), 0);
      const expectedInterest = Math.max(0, totalPayableAmount - totalLoanAmount);
      const monthlyCollectionRate = parseAmount(expectedCashFlow);
      const projectedSixMonthCollections = monthlyCollectionRate * 6;
      const activeLoanCount = activeLoans.length;
      const completedLoanCount = completedLoans.length;
      const defaultedLoanCount = defaultedLoans.length;
      const pendingLoanCount = applications.filter((app) => app.status === 'PENDING').length;
      const averageLoanAmount = loans.length > 0 ? totalLoanAmount / loans.length : 0;
      const delinquencyRate = loans.length > 0 ? (defaultedLoanCount / loans.length) * 100 : 0;
      const healthyLoans = activeLoanCount + completedLoanCount;
      const portfolioHealthScore = loans.length > 0
        ? Math.max(0, Math.min(100, ((healthyLoans - defaultedLoanCount * 0.75) / loans.length) * 100))
        : 0;
      const portfolioHealthFormula = '((active loans + completed loans) - (defaulted loans x 0.75)) / total loans';
      const realizedInterestRevenue = completedLoans.reduce((sum, loan) => (
        sum + Math.max(0, parseAmount(loan.total_payable) - parseAmount(loan.principal))
      ), 0);
      const grossProfit = realizedInterestRevenue;
      const approvalRateValue = applications.length > 0 ? (approvedApplications / applications.length) * 100 : 0;
      const memberCount = users.filter((user) => user.role === 'MEMBER').length;
      const activeUserCount = users.filter((user) => user.is_active).length;
      const totalLoanStatus = Math.max(1, activeLoanCount + completedLoanCount + defaultedLoanCount + pendingLoanCount);
      const totalRiskApplications = Math.max(1, lowRiskLoans + mediumRiskLoans + highRiskLoans + noRiskDataLoans);
      const money = (value) => formatGMAmount(value);
      const percent = (value) => `${Number(value || 0).toFixed(1)}%`;
      const loanRows = loans.map((loan) => ({
        id: loan.id,
        borrower: loan.user || loan.username || loan.application?.user || 'Unknown',
        principal: money(loan.principal),
        monthly_due: money(loan.monthly_due),
        remaining_balance: money(loan.remaining_balance),
        status: loan.status || 'N/A',
      }));
      const activeLoanRows = activeLoans.map((loan) => ({
        id: loan.id,
        borrower: loan.user || loan.username || 'Unknown',
        principal: money(loan.principal),
        monthly_due: money(loan.monthly_due),
        remaining_balance: money(loan.remaining_balance),
        status: loan.status || 'N/A',
      }));
      const defaultedLoanRows = defaultedLoans.map((loan) => ({
        id: loan.id,
        borrower: loan.user || loan.username || 'Unknown',
        principal: money(loan.principal),
        remaining_balance: money(loan.remaining_balance),
        overdue_schedules: getOverdueScheduleCount(loan),
        default_trigger: loan.default_trigger || 'Reached at least 3 overdue schedules',
        default_reason: loan.default_reason || 'Marked DEFAULTED after reaching the overdue schedule threshold.',
        disbursed_at: loan.disbursed_at ? new Date(loan.disbursed_at).toLocaleDateString() : 'N/A',
        status: loan.status || 'N/A',
      }));
      const defaultReadyLoanRows = defaultReadyLoans.map((loan) => ({
        id: loan.id,
        borrower: loan.user || loan.username || loan.application?.user || 'Unknown',
        principal: money(loan.principal),
        remaining_balance: money(loan.remaining_balance),
        overdue_schedules: getOverdueScheduleCount(loan),
        default_trigger: loan.default_trigger || 'Reached at least 3 overdue schedules',
        default_reason: loan.default_reason || 'Will be marked DEFAULTED when the default check runs.',
        disbursed_at: loan.disbursed_at ? new Date(loan.disbursed_at).toLocaleDateString() : 'N/A',
        status: loan.status || 'N/A',
      }));
      const defaultReviewRows = [...defaultedLoanRows, ...defaultReadyLoanRows];
      const completedLoanProfitRows = completedLoans.map((loan) => ({
        id: loan.id,
        borrower: loan.user || loan.username || loan.application?.user || 'Unknown',
        principal: money(loan.principal),
        total_payable: money(loan.total_payable),
        realized_profit: money(Math.max(0, parseAmount(loan.total_payable) - parseAmount(loan.principal))),
        status: loan.status || 'N/A',
      }));
      const riskRows = applications.map((app) => {
        const score = getRiskScore(app);
        return {
          id: app.id,
          borrower: app.user || app.username || 'Unknown',
          score: score == null ? 'N/A' : score,
          risk: getRiskLabel(score, app.credit_rating),
          status: app.status || 'N/A',
          requested: money(app.amount_requested),
        };
      });
      const normalizePurpose = (purpose) => {
        const cleaned = String(purpose || 'Unspecified').trim();
        if (!cleaned) return 'Unspecified';
        return cleaned.length > 34 ? `${cleaned.slice(0, 31)}...` : cleaned;
      };
      const getLoanType = (item) => (
        item.loan_type
        || item.application?.loan_type
        || item.application?.type
        || item.type
        || 'Unspecified'
      );
      const documentedApplicationCount = applications.filter((app) => getApplicationDocuments(app).length > 0).length;
      const totalApplicationDocuments = applications.reduce((sum, app) => sum + getApplicationDocuments(app).length, 0);
      const purposePatterns = Object.values(applications.reduce((groups, app) => {
        const purposeKey = normalizePurpose(getPurposeCategory(app.purpose));
        const amountValue = parseAmount(app.amount_requested);
        const documentCount = getApplicationDocuments(app).length;
        if (!groups[purposeKey]) {
          groups[purposeKey] = {
            purpose: purposeKey,
            count: 0,
            totalRequested: 0,
            approved: 0,
            pending: 0,
            rejected: 0,
            documented: 0,
            documentTotal: 0,
          };
        }
        groups[purposeKey].count += 1;
        groups[purposeKey].totalRequested += amountValue;
        groups[purposeKey].documentTotal += documentCount;
        if (documentCount > 0) groups[purposeKey].documented += 1;
        if (app.status === 'APPROVED') groups[purposeKey].approved += 1;
        if (app.status === 'PENDING') groups[purposeKey].pending += 1;
        if (app.status === 'REJECTED') groups[purposeKey].rejected += 1;
        return groups;
      }, {}))
        .map((group) => ({
          ...group,
          averageRequested: group.count > 0 ? group.totalRequested / group.count : 0,
          approvalRate: group.count > 0 ? (group.approved / group.count) * 100 : 0,
          documentRate: group.count > 0 ? (group.documented / group.count) * 100 : 0,
        }))
        .sort((a, b) => b.averageRequested - a.averageRequested);
      const loanTypePatterns = Object.values(loans.reduce((groups, loan) => {
        const typeKey = loanTypeLabels[getLoanType(loan)] || getLoanType(loan);
        const totalPayable = parseAmount(loan.total_payable);
        const remaining = parseAmount(loan.remaining_balance);
        const paid = Math.max(0, totalPayable - remaining);
        if (!groups[typeKey]) {
          groups[typeKey] = {
            type: typeKey,
            count: 0,
            totalPrincipal: 0,
            totalPayable: 0,
            totalPaid: 0,
            completed: 0,
            defaulted: 0,
          };
        }
        groups[typeKey].count += 1;
        groups[typeKey].totalPrincipal += parseAmount(loan.principal);
        groups[typeKey].totalPayable += totalPayable;
        groups[typeKey].totalPaid += paid;
        if (isCompletedLoan(loan)) groups[typeKey].completed += 1;
        if (loan.status === 'DEFAULTED') groups[typeKey].defaulted += 1;
        return groups;
      }, {}))
        .map((group) => ({
          ...group,
          averagePrincipal: group.count > 0 ? group.totalPrincipal / group.count : 0,
          repaymentRate: group.totalPayable > 0 ? (group.totalPaid / group.totalPayable) * 100 : 0,
          completionRate: group.count > 0 ? (group.completed / group.count) * 100 : 0,
        }))
        .sort((a, b) => b.repaymentRate - a.repaymentRate);
      const topPurposePattern = purposePatterns[0];
      const bestRepaymentPattern = loanTypePatterns[0];
      const weakestRepaymentPattern = loanTypePatterns.length > 1
        ? loanTypePatterns[loanTypePatterns.length - 1]
        : null;
      const purposePatternRows = purposePatterns.map((pattern) => ({
        purpose: pattern.purpose,
        applications: pattern.count,
        average_requested: money(pattern.averageRequested),
        total_requested: money(pattern.totalRequested),
        approval_rate: percent(pattern.approvalRate),
        with_documents: `${pattern.documented}/${pattern.count}`,
        document_rate: percent(pattern.documentRate),
        pending: pattern.pending,
      }));
      const loanTypePatternRows = loanTypePatterns.map((pattern) => ({
        type: pattern.type,
        loans: pattern.count,
        average_principal: money(pattern.averagePrincipal),
        repayment_rate: percent(pattern.repaymentRate),
        completion_rate: percent(pattern.completionRate),
        defaulted: pattern.defaulted,
      }));
      const pendingApplicationsForReview = applications.filter((app) => app.status === 'PENDING');
      const pendingRequestedVolume = pendingApplicationsForReview.reduce((sum, app) => sum + parseAmount(app.amount_requested), 0);
      const highRiskPendingApplications = pendingApplicationsForReview.filter((app) => (
        getRiskBand(getRiskScore(app), app.credit_rating) === 'HIGH'
      ));
      const mediumRiskPendingApplications = pendingApplicationsForReview.filter((app) => (
        getRiskBand(getRiskScore(app), app.credit_rating) === 'MEDIUM'
      ));
      const highRiskPendingVolume = highRiskPendingApplications.reduce((sum, app) => sum + parseAmount(app.amount_requested), 0);
      const totalPaidAmount = loans.reduce((sum, loan) => {
        const totalPayable = parseAmount(loan.total_payable);
        const remaining = parseAmount(loan.remaining_balance);
        return sum + Math.max(0, totalPayable - remaining);
      }, 0);
      const repaymentEfficiency = totalPayableAmount > 0 ? (totalPaidAmount / totalPayableAmount) * 100 : 0;
      const completedPrincipal = completedLoans.reduce((sum, loan) => sum + parseAmount(loan.principal), 0);
      const profitYield = completedPrincipal > 0 ? (grossProfit / completedPrincipal) * 100 : 0;
      const applicationsWithoutDocs = applications.filter((app) => getApplicationDocuments(app).length === 0);
      const documentationGapRate = applications.length > 0 ? (applicationsWithoutDocs.length / applications.length) * 100 : 0;
      const getBorrowerName = (item) => (
        item.user
        || item.username
        || item.application?.user
        || item.application?.username
        || 'Unknown'
      );
      const borrowerExposure = Object.values(loans.reduce((groups, loan) => {
        const borrower = getBorrowerName(loan);
        if (!groups[borrower]) {
          groups[borrower] = {
            borrower,
            loans: 0,
            principal: 0,
            remaining: 0,
            overdue: 0,
          };
        }
        groups[borrower].loans += 1;
        groups[borrower].principal += parseAmount(loan.principal);
        groups[borrower].remaining += parseAmount(loan.remaining_balance);
        groups[borrower].overdue += getOverdueScheduleCount(loan);
        return groups;
      }, {})).sort((a, b) => b.remaining - a.remaining);
      const topBorrowerExposure = borrowerExposure[0];
      const concentrationRate = totalLoanAmount > 0 && topBorrowerExposure
        ? (topBorrowerExposure.principal / totalLoanAmount) * 100
        : 0;
      const atRiskOpenLoans = activeLoans.filter((loan) => getOverdueScheduleCount(loan) > 0);
      const getMemberKey = (item) => (
        item.member_id
        || item.application?.member_id
        || item.user_id
        || item.id
        || item.user
        || item.username
        || getBorrowerName(item)
      );
      const getPredictionBand = (chance) => {
        if (chance >= 70) return 'High';
        if (chance >= 40) return 'Medium';
        return 'Low';
      };
      const memberPredictionGroups = {};
      users.filter((user) => user.role === 'MEMBER').forEach((user) => {
        const key = getMemberKey(user);
        memberPredictionGroups[key] = {
          key,
          borrower: user.username || 'Unknown',
          user,
          loans: [],
          applications: [],
        };
      });
      applications.forEach((app) => {
        const key = getMemberKey(app);
        if (!memberPredictionGroups[key]) {
          memberPredictionGroups[key] = {
            key,
            borrower: getBorrowerName(app),
            user: null,
            loans: [],
            applications: [],
          };
        }
        memberPredictionGroups[key].applications.push(app);
      });
      loans.forEach((loan) => {
        const key = getMemberKey(loan.application || loan);
        if (!memberPredictionGroups[key]) {
          memberPredictionGroups[key] = {
            key,
            borrower: getBorrowerName(loan),
            user: null,
            loans: [],
            applications: [],
          };
        }
        memberPredictionGroups[key].loans.push(loan);
      });
      const delinquencyPredictions = Object.values(memberPredictionGroups)
        .map((group) => {
          const groupLoans = group.loans;
          const groupApplications = group.applications;
          const groupActiveLoans = groupLoans.filter((loan) => loan.status === 'ACTIVE');
          const groupCompletedLoans = groupLoans.filter(isCompletedLoan);
          const groupDefaultedLoans = groupLoans.filter((loan) => loan.status === 'DEFAULTED');
          const groupPendingApplications = groupApplications.filter((app) => app.status === 'PENDING');
          const overdueSchedules = groupLoans.reduce((sum, loan) => sum + getOverdueScheduleCount(loan), 0);
          const totalPayable = groupLoans.reduce((sum, loan) => sum + parseAmount(loan.total_payable), 0);
          const totalRemaining = groupLoans.reduce((sum, loan) => sum + parseAmount(loan.remaining_balance), 0);
          const totalPaid = Math.max(0, totalPayable - totalRemaining);
          const repaymentRate = totalPayable > 0 ? (totalPaid / totalPayable) * 100 : 0;
          const totalExposure = groupLoans.reduce((sum, loan) => sum + parseAmount(loan.remaining_balance), 0)
            + groupPendingApplications.reduce((sum, app) => sum + parseAmount(app.amount_requested), 0);
          const latestApplication = [...groupApplications].sort((a, b) => (
            new Date(b.applied_at || 0).getTime() - new Date(a.applied_at || 0).getTime()
          ))[0];
          const creditScore = Number(group.user?.credit_score || latestApplication?.credit_score || 0);
          const riskBand = getRiskBand(getRiskScore(latestApplication || {}), latestApplication?.credit_rating || group.user?.credit_rating);
          const factors = [];
          let score = 12;

          if (groupDefaultedLoans.length > 0) {
            const impact = Math.min(42, groupDefaultedLoans.length * 28);
            score += impact;
            factors.push(`${groupDefaultedLoans.length} defaulted loan${groupDefaultedLoans.length === 1 ? '' : 's'} (+${impact})`);
          }
          if (overdueSchedules > 0) {
            const impact = Math.min(36, overdueSchedules * 12);
            score += impact;
            factors.push(`${overdueSchedules} overdue schedule${overdueSchedules === 1 ? '' : 's'} (+${impact})`);
          }
          if (repaymentRate > 0 && repaymentRate < 35) {
            score += 18;
            factors.push(`Low repayment progress at ${percent(repaymentRate)} (+18)`);
          } else if (repaymentRate >= 80) {
            score -= 12;
            factors.push(`Strong repayment progress at ${percent(repaymentRate)} (-12)`);
          }
          if (groupCompletedLoans.length > 0) {
            const impact = Math.min(24, groupCompletedLoans.length * 8);
            score -= impact;
            factors.push(`${groupCompletedLoans.length} completed loan${groupCompletedLoans.length === 1 ? '' : 's'} (-${impact})`);
          }
          if (groupActiveLoans.length > 1) {
            const impact = groupActiveLoans.length * 5;
            score += impact;
            factors.push(`${groupActiveLoans.length} active loans (+${impact})`);
          }
          if (groupPendingApplications.length > 0) {
            const impact = groupPendingApplications.length * 4;
            score += impact;
            factors.push(`${groupPendingApplications.length} pending application${groupPendingApplications.length === 1 ? '' : 's'} (+${impact})`);
          }
          if (riskBand === 'HIGH') {
            score += 16;
            factors.push('Latest application is high risk (+16)');
          } else if (riskBand === 'MEDIUM') {
            score += 8;
            factors.push('Latest application is medium risk (+8)');
          }
          if (creditScore > 0 && creditScore < 500) {
            score += 15;
            factors.push(`Low credit score ${creditScore} (+15)`);
          } else if (creditScore >= 750) {
            score -= 8;
            factors.push(`Strong credit score ${creditScore} (-8)`);
          }

          const chance = Math.max(5, Math.min(95, score));
          const historyItems = groupLoans.length + groupApplications.length;
          const confidence = historyItems >= 4 ? 'High' : historyItems >= 2 ? 'Medium' : 'Low';
          if (factors.length === 0) factors.push('Limited history; using baseline delinquency chance');

          return {
            borrower: group.borrower,
            chance,
            band: getPredictionBand(chance),
            confidence,
            activeLoans: groupActiveLoans.length,
            completedLoans: groupCompletedLoans.length,
            defaultedLoans: groupDefaultedLoans.length,
            pendingApplications: groupPendingApplications.length,
            overdueSchedules,
            repaymentRate,
            exposure: totalExposure,
            factors,
          };
        })
        .filter((prediction) => (
          prediction.activeLoans > 0
          || prediction.completedLoans > 0
          || prediction.defaultedLoans > 0
          || prediction.pendingApplications > 0
        ))
        .sort((a, b) => b.chance - a.chance);
      const highDelinquencyPredictions = delinquencyPredictions.filter((prediction) => prediction.band === 'High');
      const averageDelinquencyChance = delinquencyPredictions.length > 0
        ? delinquencyPredictions.reduce((sum, prediction) => sum + prediction.chance, 0) / delinquencyPredictions.length
        : 0;
      const highestDelinquencyPrediction = delinquencyPredictions[0];
      const predictionRows = delinquencyPredictions.map((prediction) => ({
        borrower: prediction.borrower,
        chance: percent(prediction.chance),
        risk: prediction.band,
        confidence: prediction.confidence,
        active_loans: prediction.activeLoans,
        defaulted: prediction.defaultedLoans,
        overdue_schedules: prediction.overdueSchedules,
        repayment_rate: percent(prediction.repaymentRate),
        exposure: money(prediction.exposure),
        drivers: prediction.factors.join('; '),
      }));
      const intelligenceCards = [
        {
          label: 'Repayment Efficiency',
          value: percent(repaymentEfficiency),
          note: `${money(totalPaidAmount)} paid of ${money(totalPayableAmount)} payable`,
          tone: repaymentEfficiency >= 70 ? 'good' : repaymentEfficiency >= 40 ? 'warning' : 'danger',
        },
        {
          label: 'Approval Risk Queue',
          value: highRiskPendingApplications.length,
          note: `${money(highRiskPendingVolume)} high-risk pending value`,
          tone: highRiskPendingApplications.length > 0 ? 'danger' : mediumRiskPendingApplications.length > 0 ? 'warning' : 'good',
        },
        {
          label: 'Concentration Watch',
          value: topBorrowerExposure ? percent(concentrationRate) : 'N/A',
          note: topBorrowerExposure ? `${topBorrowerExposure.borrower} holds ${money(topBorrowerExposure.principal)} principal` : 'No borrower exposure yet',
          tone: concentrationRate >= 35 ? 'warning' : 'good',
        },
        {
          label: 'Document Gaps',
          value: `${applicationsWithoutDocs.length}`,
          note: `${percent(documentationGapRate)} of applications have no supporting files`,
          tone: documentationGapRate > 25 ? 'warning' : 'good',
        },
      ];
      const recommendedActions = [
        defaultReadyLoans.length > 0 && {
          priority: 'High',
          signal: `${defaultReadyLoans.length} active loan${defaultReadyLoans.length === 1 ? '' : 's'} reached the default threshold`,
          action: 'Review overdue schedules and run default handling before approving more exposure.',
        },
        highRiskPendingApplications.length > 0 && {
          priority: 'High',
          signal: `${highRiskPendingApplications.length} high-risk pending application${highRiskPendingApplications.length === 1 ? '' : 's'}`,
          action: 'Review borrower profile, open loans, documents, and payment history before approving.',
        },
        applicationsWithoutDocs.length > 0 && {
          priority: documentationGapRate > 25 ? 'Medium' : 'Low',
          signal: `${applicationsWithoutDocs.length} application${applicationsWithoutDocs.length === 1 ? '' : 's'} missing supporting documents`,
          action: 'Ask members to attach proof before moving those applications forward.',
        },
        concentrationRate >= 35 && topBorrowerExposure && {
          priority: 'Medium',
          signal: `${topBorrowerExposure.borrower} represents ${percent(concentrationRate)} of principal exposure`,
          action: 'Avoid stacking new approvals on one borrower until repayments reduce exposure.',
        },
        atRiskOpenLoans.length > 0 && {
          priority: 'Medium',
          signal: `${atRiskOpenLoans.length} active loan${atRiskOpenLoans.length === 1 ? '' : 's'} already has overdue schedules`,
          action: 'Prioritize reminders and payment follow-up before the default threshold is reached.',
        },
        pendingApplicationsForReview.length > 0 && pendingRequestedVolume > 0 && {
          priority: 'Low',
          signal: `${money(pendingRequestedVolume)} requested in pending applications`,
          action: 'Use risk score, documents, and loan purpose patterns to decide which requests to review first.',
        },
      ].filter(Boolean);
      if (recommendedActions.length === 0) {
        recommendedActions.push({
          priority: 'Stable',
          signal: 'No urgent risk signals detected',
          action: 'Keep monitoring repayment efficiency, document coverage, and pending approvals.',
        });
      }
      const intelligenceRows = recommendedActions.map((item) => ({
        priority: item.priority,
        signal: item.signal,
        recommendation: item.action,
      }));
      const patternInsights = [
        topPurposePattern
          ? {
              label: 'Largest average request',
              value: topPurposePattern.purpose,
              note: `${money(topPurposePattern.averageRequested)} average requested`,
            }
          : {
              label: 'Largest average request',
              value: 'No application data',
              note: 'Purpose patterns will appear after applications are submitted.',
            },
        bestRepaymentPattern
          ? {
              label: 'Best repayment behavior',
              value: bestRepaymentPattern.type,
              note: `${percent(bestRepaymentPattern.repaymentRate)} of payable amount recorded as paid`,
            }
          : {
              label: 'Best repayment behavior',
              value: 'No loan data',
              note: 'Repayment patterns will appear after loans are approved.',
            },
        weakestRepaymentPattern
          ? {
              label: 'Needs monitoring',
              value: weakestRepaymentPattern.type,
              note: `${percent(weakestRepaymentPattern.repaymentRate)} repayment rate across ${weakestRepaymentPattern.count} loans`,
            }
          : {
              label: 'Needs monitoring',
              value: defaultedLoanCount > 0 ? 'Defaulted loans' : 'No weak pattern yet',
              note: defaultedLoanCount > 0 ? `${defaultedLoanCount} defaulted loans need follow-up` : 'More repayment history is needed.',
            },
        {
          label: 'Document coverage',
          value: `${documentedApplicationCount}/${applications.length}`,
          note: `${totalApplicationDocuments} supporting document${totalApplicationDocuments === 1 ? '' : 's'} attached`,
        },
      ];
      const statusSegments = [
        { label: 'Active', value: activeLoanCount, color: '#16a34a' },
        { label: 'Completed', value: completedLoanCount, color: '#0ea5e9' },
        { label: 'Defaulted', value: defaultedLoanCount, color: '#dc2626' },
        { label: 'Pending', value: pendingLoanCount, color: '#d97706' },
      ];
      const riskSegments = [
        { label: 'Low Risk', value: lowRiskLoans, color: '#16a34a' },
        { label: 'Medium Risk', value: mediumRiskLoans, color: '#d97706' },
        { label: 'High Risk', value: highRiskLoans, color: '#dc2626' },
        { label: 'Unscored', value: noRiskDataLoans, color: '#64748b' },
      ];
      const analyticsCards = [
        {
          label: 'Portfolio Health',
          value: percent(portfolioHealthScore),
          note: 'Active/completed loans minus default pressure',
          tone: portfolioHealthScore >= 75 ? 'good' : portfolioHealthScore >= 50 ? 'warning' : 'danger',
          detail: {
            title: 'Portfolio Health',
            value: percent(portfolioHealthScore),
            description: 'Portfolio health is a quick quality score for the loan book. Active and completed loans improve it, while defaulted loans reduce it. The score is capped from 0% to 100%.',
            items: [
              { label: 'Formula', value: portfolioHealthFormula },
              { label: 'Healthy loans', value: healthyLoans },
              { label: 'Defaulted loans', value: defaultedLoanCount },
              { label: 'Total loans', value: loans.length },
            ],
            columns: [
              { label: 'Loan ID', key: 'id' },
              { label: 'Borrower', key: 'borrower' },
              { label: 'Principal', key: 'principal' },
              { label: 'Status', key: 'status' },
            ],
            rows: loanRows,
          },
        },
        {
          label: 'Forecast Cash Flow',
          value: money(monthlyCollectionRate),
          note: 'Scheduled monthly collections from active loans',
          tone: 'primary',
          detail: {
            title: 'Forecast Cash Flow',
            value: money(monthlyCollectionRate),
            description: 'Forecast cash flow estimates the monthly cash expected from active loan payment schedules. It is calculated from current active loan monthly dues and should be treated as expected collections, not confirmed payments received.',
            items: [
              { label: 'Formula', value: 'Sum of monthly due amounts from active loans' },
              { label: 'Active loans', value: activeLoanCount },
              { label: 'Six-month projection', value: money(projectedSixMonthCollections) },
            ],
            columns: [
              { label: 'Loan ID', key: 'id' },
              { label: 'Borrower', key: 'borrower' },
              { label: 'Monthly Due', key: 'monthly_due' },
              { label: 'Remaining', key: 'remaining_balance' },
            ],
            rows: activeLoanRows,
          },
        },
        {
          label: 'Delinquency',
          value: percent(delinquencyRate),
          note: `${defaultedLoanCount} loans need attention`,
          info: 'A loan becomes DEFAULTED when it has 3 or more overdue payment schedules and the default check runs.',
          tone: delinquencyRate > 15 ? 'danger' : delinquencyRate > 5 ? 'warning' : 'good',
          detail: {
            title: 'Delinquency',
            value: percent(delinquencyRate),
            description: 'Delinquency is the share of loans currently marked DEFAULTED. The system defaults an active loan after it reaches 3 overdue payment schedules.',
            items: [
              { label: 'Default rule', value: '3 overdue payment schedules' },
              { label: 'Defaulted loans', value: defaultedLoanCount },
              { label: 'Active loans at threshold', value: defaultReadyLoans.length },
              { label: 'Total loans', value: loans.length },
            ],
            columns: [
              { label: 'Loan ID', key: 'id' },
              { label: 'Borrower', key: 'borrower' },
              { label: 'Principal', key: 'principal' },
              { label: 'Remaining', key: 'remaining_balance' },
              { label: 'Overdue Schedules', key: 'overdue_schedules' },
              { label: 'Default Trigger', key: 'default_trigger' },
              { label: 'Reason', key: 'default_reason' },
              { label: 'Disbursed', key: 'disbursed_at' },
            ],
            rows: defaultReviewRows,
          },
        },
        {
          label: 'Gross Profit',
          value: money(grossProfit),
          note: `${completedLoanCount} completed loans`,
          tone: 'good',
          detail: {
            title: 'Gross Profit',
            value: money(grossProfit),
            description: 'Gross profit is realized profit from completed loans. It is calculated per completed loan as total payable minus principal.',
            items: [
              { label: 'Formula', value: 'Completed loan total payable - principal' },
              { label: 'Realized gross profit', value: money(grossProfit) },
              { label: 'Projected portfolio profit', value: money(expectedInterest) },
              { label: 'Completed loans', value: completedLoanCount },
            ],
            columns: [
              { label: 'Loan ID', key: 'id' },
              { label: 'Borrower', key: 'borrower' },
              { label: 'Principal', key: 'principal' },
              { label: 'Total Payable', key: 'total_payable' },
              { label: 'Realized Profit', key: 'realized_profit' },
              { label: 'Status', key: 'status' },
            ],
            rows: completedLoanProfitRows,
          },
        },
        {
          label: 'Average Loan Size',
          value: money(averageLoanAmount),
          note: `${loans.length} loans tracked`,
          tone: 'primary',
          detail: {
            title: 'Average Loan Size',
            value: money(averageLoanAmount),
            description: 'Average principal amount across the loan portfolio.',
            items: [
              { label: 'Total principal', value: money(totalLoanAmount) },
              { label: 'Total loans', value: loans.length },
            ],
            columns: [
              { label: 'Loan ID', key: 'id' },
              { label: 'Borrower', key: 'borrower' },
              { label: 'Principal', key: 'principal' },
              { label: 'Status', key: 'status' },
            ],
            rows: loanRows,
          },
        },
        {
          label: 'Approval Rate',
          value: percent(approvalRateValue),
          note: `${approvedApplications} of ${applications.length} applications`,
          tone: 'primary',
          detail: {
            title: 'Approval Rate',
            value: percent(approvalRateValue),
            description: 'Application approval rate across all tracked applications.',
            items: [
              { label: 'Approved applications', value: approvedApplications },
              { label: 'Pending applications', value: pendingLoanCount },
              { label: 'Total applications', value: applications.length },
            ],
            columns: [
              { label: 'Application ID', key: 'id' },
              { label: 'Borrower', key: 'borrower' },
              { label: 'Requested', key: 'requested' },
              { label: 'Risk', key: 'risk' },
              { label: 'Status', key: 'status' },
            ],
            rows: riskRows,
          },
        },
      ];

      return (
        <div className="analytics-workspace">
          <Card className="shadow-sm analytics-hero-card">
            <Card.Body>
              <div className="analytics-hero-content">
                <div>
                  <div className="gm-eyebrow">Analytics</div>
                  <h2>Portfolio intelligence</h2>
                  <p>Track loan health, collections, risk, and member activity from one focused view.</p>
                </div>
                <div className="analytics-health-panel">
                  <span>Portfolio Health</span>
                  <strong>{percent(portfolioHealthScore)}</strong>
                  <small>Active and completed loans improve this score. Defaults reduce it.</small>
                  <div className="analytics-mini-bar">
                    <i style={{ width: `${Math.min(100, portfolioHealthScore)}%` }} />
                  </div>
                </div>
              </div>
            </Card.Body>
          </Card>

          <Card className="shadow-sm analytics-panel-card analytics-intelligence-panel">
            <Card.Header className="analytics-panel-header">
              <div>
                <div className="gm-eyebrow">Decision Intelligence</div>
                <h3>Signals from current portfolio data</h3>
              </div>
              <button
                type="button"
                className="analytics-detail-link"
                onClick={() => openAnalyticsDetail({
                  title: 'Decision Intelligence',
                  value: `${recommendedActions.length} signal${recommendedActions.length === 1 ? '' : 's'}`,
                  description: 'This panel combines loan repayment progress, pending approval risk, borrower concentration, overdue schedules, and supporting document coverage to surface operational recommendations.',
                  items: [
                    { label: 'Repayment efficiency', value: percent(repaymentEfficiency) },
                    { label: 'High-risk pending value', value: money(highRiskPendingVolume) },
                    { label: 'Missing document applications', value: applicationsWithoutDocs.length },
                    { label: 'Profit yield on completed principal', value: percent(profitYield) },
                  ],
                  columns: [
                    { label: 'Priority', key: 'priority' },
                    { label: 'Signal', key: 'signal' },
                    { label: 'Recommendation', key: 'recommendation' },
                  ],
                  rows: intelligenceRows,
                })}
              >
                View analysis
              </button>
            </Card.Header>
            <Card.Body>
              <div className="analytics-intelligence-grid">
                {intelligenceCards.map((card) => (
                  <div className={`analytics-intelligence-card ${card.tone}`} key={card.label}>
                    <span>{card.label}</span>
                    <strong>{card.value}</strong>
                    <small>{card.note}</small>
                  </div>
                ))}
              </div>
              <div className="analytics-recommendation-list">
                {recommendedActions.slice(0, 4).map((item) => (
                  <div className="analytics-recommendation-row" key={`${item.priority}-${item.signal}`}>
                    <span className={`analytics-priority-pill ${item.priority.toLowerCase()}`}>{item.priority}</span>
                    <div>
                      <strong>{item.signal}</strong>
                      <small>{item.action}</small>
                    </div>
                  </div>
                ))}
              </div>
            </Card.Body>
          </Card>

          <Card className="shadow-sm analytics-panel-card analytics-prediction-panel">
            <Card.Header className="analytics-panel-header">
              <div>
                <div className="gm-eyebrow">Predictive Analytics</div>
                <h3>User delinquency chance</h3>
                <p>Estimates which members may become delinquent based on previous repayment and application history.</p>
              </div>
              <button
                type="button"
                className="analytics-detail-link"
                onClick={() => openAnalyticsDetail({
                  title: 'User Delinquency Prediction',
                  value: highestDelinquencyPrediction ? `${highestDelinquencyPrediction.borrower} - ${percent(highestDelinquencyPrediction.chance)}` : 'No history yet',
                  description: 'Prediction uses defaulted loans, overdue schedules, repayment progress, active and pending loan count, latest application risk, credit score, and exposure. Risk is the predicted delinquency chance band: Low is below 40%, Medium is 40% to 69%, and High is 70% or higher. Confidence is how much borrower history supports the prediction: Low uses limited history, Medium uses some history, and High uses stronger history. It is a decision-support signal, not an automatic approval or rejection.',
                  items: [
                    { label: 'High chance users', value: highDelinquencyPredictions.length },
                    { label: 'Average predicted chance', value: percent(averageDelinquencyChance) },
                    { label: 'Users with history', value: delinquencyPredictions.length },
                    { label: 'Top predicted user', value: highestDelinquencyPrediction?.borrower || 'N/A' },
                  ],
                  columns: [
                    { label: 'Borrower', key: 'borrower' },
                    { label: 'Chance', key: 'chance' },
                    { label: 'Risk', key: 'risk' },
                    { label: 'Confidence', key: 'confidence' },
                    { label: 'Active Loans', key: 'active_loans' },
                    { label: 'Defaulted', key: 'defaulted' },
                    { label: 'Overdue Schedules', key: 'overdue_schedules' },
                    { label: 'Repayment Rate', key: 'repayment_rate' },
                    { label: 'Exposure', key: 'exposure' },
                    { label: 'Drivers', key: 'drivers' },
                  ],
                  rows: predictionRows,
                })}
              >
                View all predictions
              </button>
            </Card.Header>
            <Card.Body>
              <div className="analytics-definition-strip">
                <div>
                  <strong>Risk</strong>
                  <span>Predicted delinquency chance: Low below 40%, Medium 40% to 69%, High 70% or higher.</span>
                </div>
                <div>
                  <strong>Confidence</strong>
                  <span>How much user history supports the prediction: more loans/applications means stronger confidence.</span>
                </div>
              </div>
              <div className="analytics-prediction-summary">
                <div>
                  <span>High chance users</span>
                  <strong>{highDelinquencyPredictions.length}</strong>
                  <small>Members at 70% or higher predicted delinquency chance.</small>
                </div>
                <div>
                  <span>Average chance</span>
                  <strong>{percent(averageDelinquencyChance)}</strong>
                  <small>Average across members with loan or application history.</small>
                </div>
                <div>
                  <span>Top risk exposure</span>
                  <strong>{highestDelinquencyPrediction ? money(highestDelinquencyPrediction.exposure) : money(0)}</strong>
                  <small>{highestDelinquencyPrediction?.borrower || 'No borrower history yet'}</small>
                </div>
              </div>

              <div className="analytics-prediction-list">
                {delinquencyPredictions.length > 0 ? delinquencyPredictions.slice(0, 5).map((prediction) => (
                  <div className={`analytics-prediction-row ${prediction.band.toLowerCase()}`} key={prediction.borrower}>
                    <div className="analytics-prediction-main">
                      <div>
                        <strong>{prediction.borrower}</strong>
                        <span>{prediction.band} chance - {prediction.confidence} confidence</span>
                      </div>
                      <b>{percent(prediction.chance)}</b>
                    </div>
                    <div className="analytics-prediction-meter">
                      <i style={{ width: `${prediction.chance}%` }} />
                    </div>
                    <div className="analytics-prediction-factors">
                      {prediction.factors.slice(0, 3).map((factor) => (
                        <span key={factor}>{factor}</span>
                      ))}
                    </div>
                  </div>
                )) : (
                  <div className="analytics-empty-note">No user loan history is available for delinquency prediction yet.</div>
                )}
              </div>
            </Card.Body>
          </Card>

          <div className="analytics-kpi-grid">
            {analyticsCards.map((card) => (
              <button
                type="button"
                key={card.label}
                className={`analytics-kpi-card ${card.tone}`}
                onClick={() => openAnalyticsDetail(card.detail)}
              >
                <span className="analytics-kpi-label">
                  {card.label}
                  {card.info && (
                    <span className="analytics-info-icon" title={card.info} aria-label={card.info}>
                      i
                    </span>
                  )}
                </span>
                <strong>{card.value}</strong>
                <small>{card.note}</small>
              </button>
            ))}
          </div>

          <Card className="shadow-sm analytics-panel-card analytics-pattern-card">
            <Card.Header className="analytics-panel-header">
              <div>
                <div className="gm-eyebrow">Pattern Recognition</div>
                <h3>What the loan data is showing</h3>
              </div>
              <span className="badge bg-light text-dark">Purpose + documents + repayment</span>
            </Card.Header>
            <Card.Body>
              <div className="analytics-insight-grid">
                {patternInsights.map((insight) => (
                  <div className="analytics-insight-card" key={insight.label}>
                    <span>{insight.label}</span>
                    <strong>{insight.value}</strong>
                    <small>{insight.note}</small>
                  </div>
                ))}
              </div>

              <div className="analytics-pattern-grid">
                <div>
                  <div className="analytics-pattern-heading">
                    <strong>Average requested value by purpose</strong>
                    <button
                      type="button"
                      onClick={() => openAnalyticsDetail({
                        title: 'Average Requested Value by Purpose',
                        value: topPurposePattern ? money(topPurposePattern.averageRequested) : money(0),
                        description: 'Groups applications by the selected purpose category, then compares average requested amount, total requested amount, approval rate, and supporting document coverage.',
                        items: [
                          { label: 'Purpose groups', value: purposePatterns.length },
                          { label: 'Highest average purpose', value: topPurposePattern?.purpose || 'N/A' },
                          { label: 'Applications with documents', value: `${documentedApplicationCount}/${applications.length}` },
                        ],
                        columns: [
                          { label: 'Purpose', key: 'purpose' },
                          { label: 'Applications', key: 'applications' },
                          { label: 'Average Requested', key: 'average_requested' },
                          { label: 'Total Requested', key: 'total_requested' },
                          { label: 'Approval Rate', key: 'approval_rate' },
                          { label: 'With Documents', key: 'with_documents' },
                          { label: 'Document Rate', key: 'document_rate' },
                          { label: 'Pending', key: 'pending' },
                        ],
                        rows: purposePatternRows,
                      })}
                    >
                      View detail
                    </button>
                  </div>
                  <div className="analytics-pattern-list">
                    {purposePatterns.length > 0 ? purposePatterns.slice(0, 5).map((pattern) => {
                      const maxAverage = Math.max(1, purposePatterns[0]?.averageRequested || 1);
                      return (
                        <div className="analytics-pattern-row" key={pattern.purpose}>
                          <div>
                            <strong>{pattern.purpose}</strong>
                            <span>{pattern.count} applications - {percent(pattern.approvalRate)} approved - {percent(pattern.documentRate)} documented</span>
                          </div>
                          <div className="analytics-pattern-meter">
                            <i style={{ width: `${Math.min(100, (pattern.averageRequested / maxAverage) * 100)}%` }} />
                          </div>
                          <b>{money(pattern.averageRequested)}</b>
                        </div>
                      );
                    }) : (
                      <div className="analytics-empty-note">No application purposes to analyze yet.</div>
                    )}
                  </div>
                </div>

                <div>
                  <div className="analytics-pattern-heading">
                    <strong>Repayment behavior by loan type</strong>
                    <button
                      type="button"
                      onClick={() => openAnalyticsDetail({
                        title: 'Repayment Behavior by Loan Type',
                        value: bestRepaymentPattern ? bestRepaymentPattern.type : 'N/A',
                        description: 'Compares each loan type by recorded paid amount versus total payable, completion rate, and defaults.',
                        items: [
                          { label: 'Loan type groups', value: loanTypePatterns.length },
                          { label: 'Best repayment type', value: bestRepaymentPattern?.type || 'N/A' },
                        ],
                        columns: [
                          { label: 'Loan Type', key: 'type' },
                          { label: 'Loans', key: 'loans' },
                          { label: 'Average Principal', key: 'average_principal' },
                          { label: 'Repayment Rate', key: 'repayment_rate' },
                          { label: 'Completion Rate', key: 'completion_rate' },
                          { label: 'Defaulted', key: 'defaulted' },
                        ],
                        rows: loanTypePatternRows,
                      })}
                    >
                      View detail
                    </button>
                  </div>
                  <div className="analytics-pattern-list">
                    {loanTypePatterns.length > 0 ? loanTypePatterns.map((pattern) => (
                      <div className="analytics-pattern-row" key={pattern.type}>
                        <div>
                          <strong>{pattern.type}</strong>
                          <span>{pattern.count} loans - {percent(pattern.completionRate)} complete</span>
                        </div>
                        <div className="analytics-pattern-meter repayment">
                          <i style={{ width: `${Math.min(100, pattern.repaymentRate)}%` }} />
                        </div>
                        <b>{percent(pattern.repaymentRate)}</b>
                      </div>
                    )) : (
                      <div className="analytics-empty-note">No approved loans to analyze yet.</div>
                    )}
                  </div>
                </div>
              </div>
            </Card.Body>
          </Card>

          <div className="analytics-panel-grid">
            <Card className="shadow-sm analytics-panel-card">
              <Card.Header className="analytics-panel-header">
                <div>
                  <div className="gm-eyebrow">Loan Mix</div>
                  <h3>Status distribution</h3>
                </div>
                <span className="badge bg-light text-dark">{loans.length + pendingLoanCount} tracked</span>
              </Card.Header>
              <Card.Body>
                <div className="analytics-status-list">
                  {statusSegments.map((segment) => (
                    <button
                      type="button"
                      className="analytics-status-row"
                      key={segment.label}
                      onClick={() => openAnalyticsDetail({
                        title: `${segment.label} Loans`,
                        value: segment.value,
                        description: `${segment.label} share of the current loan and application pipeline.`,
                        items: [{ label: 'Portfolio share', value: `${((segment.value / totalLoanStatus) * 100).toFixed(1)}%` }],
                        columns: segment.label === 'Pending' ? [
                          { label: 'Application ID', key: 'id' },
                          { label: 'Borrower', key: 'borrower' },
                          { label: 'Requested', key: 'requested' },
                          { label: 'Risk', key: 'risk' },
                          { label: 'Status', key: 'status' },
                        ] : [
                          { label: 'Loan ID', key: 'id' },
                          { label: 'Borrower', key: 'borrower' },
                          { label: 'Principal', key: 'principal' },
                          { label: 'Status', key: 'status' },
                        ],
                        rows: segment.label === 'Pending'
                          ? riskRows.filter((row) => row.status === 'PENDING')
                          : loanRows.filter((loan) => loan.status === segment.label.toUpperCase()),
                      })}
                    >
                      <span>{segment.label}</span>
                      <div className="analytics-status-track">
                        <i style={{ width: `${(segment.value / totalLoanStatus) * 100}%`, backgroundColor: segment.color }} />
                      </div>
                      <strong>{segment.value}</strong>
                    </button>
                  ))}
                </div>
              </Card.Body>
            </Card>

            <Card className="shadow-sm analytics-panel-card">
              <Card.Header className="analytics-panel-header">
                <div>
                  <div className="gm-eyebrow">Risk</div>
                  <h3>Borrower profile</h3>
                </div>
                <span className="badge bg-light text-dark">{applications.length} applications</span>
              </Card.Header>
              <Card.Body>
                <div className="analytics-status-list">
                  {riskSegments.map((segment) => (
                    <button
                      type="button"
                      className="analytics-status-row"
                      key={segment.label}
                      onClick={() => openAnalyticsDetail({
                        title: segment.label,
                        value: segment.value,
                        description: 'Borrower application risk grouping based on available score and rating data.',
                        items: [{ label: 'Risk share', value: `${((segment.value / totalRiskApplications) * 100).toFixed(1)}%` }],
                        columns: [
                          { label: 'Application ID', key: 'id' },
                          { label: 'Borrower', key: 'borrower' },
                          { label: 'Score', key: 'score' },
                          { label: 'Risk', key: 'risk' },
                          { label: 'Requested', key: 'requested' },
                        ],
                        rows: riskRows.filter((row) => {
                          if (segment.label === 'Unscored') return row.score === 'N/A';
                          return row.risk.toLowerCase().includes(segment.label.split(' ')[0].toLowerCase());
                        }),
                      })}
                    >
                      <span>{segment.label}</span>
                      <div className="analytics-status-track">
                        <i style={{ width: `${(segment.value / totalRiskApplications) * 100}%`, backgroundColor: segment.color }} />
                      </div>
                      <strong>{segment.value}</strong>
                    </button>
                  ))}
                </div>
              </Card.Body>
            </Card>
          </div>

          <div className="analytics-panel-grid compact">
            <Card className="shadow-sm analytics-panel-card">
              <Card.Header className="analytics-panel-header">
                <div>
                  <div className="gm-eyebrow">Financials</div>
                  <h3>Portfolio value</h3>
                </div>
              </Card.Header>
              <Card.Body>
                <div className="analytics-snapshot-grid">
                  <div><span>Total principal</span><strong>{money(totalLoanAmount)}</strong></div>
                  <div><span>Total payable</span><strong>{money(totalPayableAmount)}</strong></div>
                  <div><span>Expected interest</span><strong>{money(expectedInterest)}</strong></div>
                  <div><span>Six-month collections</span><strong>{money(projectedSixMonthCollections)}</strong></div>
                </div>
              </Card.Body>
            </Card>

            <Card className="shadow-sm analytics-panel-card">
              <Card.Header className="analytics-panel-header">
                <div>
                  <div className="gm-eyebrow">Members</div>
                  <h3>Account activity</h3>
                </div>
              </Card.Header>
              <Card.Body>
                <div className="analytics-snapshot-grid">
                  <div><span>Members</span><strong>{memberCount}</strong></div>
                  <div><span>Active users</span><strong>{activeUserCount}</strong></div>
                  <div><span>Pending reviews</span><strong>{pendingLoanCount}</strong></div>
                  <div><span>Approval rate</span><strong>{percent(approvalRateValue)}</strong></div>
                </div>
              </Card.Body>
            </Card>
          </div>

          <Modal show={showAnalyticsDetailModal} onHide={() => setShowAnalyticsDetailModal(false)} centered size="lg">
            <Modal.Header closeButton>
              <Modal.Title>{analyticsDetail?.title || 'Analytics Detail'}</Modal.Title>
            </Modal.Header>
            <Modal.Body>
              {analyticsDetail ? (
                <>
                  <div className="reports-preview-heading">
                    <div>
                      <div className="gm-eyebrow">Drilldown</div>
                      <h3>{analyticsDetail.value}</h3>
                      <p>{analyticsDetail.description}</p>
                    </div>
                  </div>
                  {analyticsDetail.items?.length > 0 && (
                    <div className="reports-preview-grid">
                      {analyticsDetail.items.map((item) => (
                        <div key={item.label}>
                          <span>{item.label}</span>
                          <strong>{item.detail || item.value}</strong>
                        </div>
                      ))}
                    </div>
                  )}
                  {analyticsDetail.columns && (
                    <Table responsive hover size="sm" className="reports-detail-table analytics-detail-table">
                      <thead>
                        <tr>
                          {analyticsDetail.columns.map((column) => (
                            <th key={column.key}>{column.label}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {analyticsDetail.rows?.length > 0 ? analyticsDetail.rows.slice(0, 50).map((row, rowIndex) => (
                          <tr key={`analytics-row-${rowIndex}`}>
                            {analyticsDetail.columns.map((column) => (
                              <td key={`${rowIndex}-${column.key}`}>{row[column.key] ?? 'N/A'}</td>
                            ))}
                          </tr>
                        )) : (
                          <tr>
                            <td colSpan={analyticsDetail.columns.length} className="text-center text-muted py-3">
                              No matching rows for this metric.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </Table>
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
        </div>
      );
    };

    const renderAuditLogSection = () => {
      const categoryOptions = ['All', 'Relevant', ...Array.from(new Set(auditLogs
        .map((log) => String(log.category || log.type || '').toUpperCase())
        .filter(Boolean)))];
      const relevantCount = auditLogs.filter((log) => {
        const category = String(log.category || log.type || '').toUpperCase();
        return !['SYSTEM', 'DEBUG'].includes(category);
      }).length;
      const loginCount = auditLogs.filter((log) => String(log.category || log.type || '').toUpperCase().includes('LOGIN')).length;
      const loanLogCount = auditLogs.filter((log) => String(log.category || log.type || '').toUpperCase().includes('LOAN')).length;
      const systemCount = auditLogs.filter((log) => {
        const category = String(log.category || log.type || '').toUpperCase();
        return category.includes('SYSTEM') || category.includes('DEBUG') || category.includes('AUDIT');
      }).length;
      const auditStats = [
        { label: 'Visible Events', value: filteredAuditLogs.length, note: `${auditLogs.length} total logs` },
        { label: 'Relevant Events', value: relevantCount, note: 'Non-debug activity' },
        { label: 'Login Events', value: loginCount, note: 'Authentication trail' },
        { label: 'Loan Events', value: loanLogCount, note: 'Loan activity' },
      ];
      const getAuditTone = (entry) => {
        const category = String(entry.category || entry.type || '').toUpperCase();
        const action = String(entry.action || '').toUpperCase();
        if (category.includes('ERROR') || action.includes('FAILED') || action.includes('REJECT')) return 'danger';
        if (category.includes('LOGIN') || category.includes('LOGOUT')) return 'primary';
        if (category.includes('LOAN') || action.includes('APPROVE')) return 'good';
        if (category.includes('SYSTEM') || category.includes('AUDIT')) return 'neutral';
        return 'warning';
      };
      const formatAuditTime = (timestamp) => {
        if (!timestamp) return 'No timestamp';
        const parsed = new Date(timestamp);
        return Number.isNaN(parsed.getTime()) ? 'Invalid timestamp' : parsed.toLocaleString();
      };

      return (
        <div className="audit-workspace">
          <Card className="shadow-sm audit-hero-card">
            <Card.Body>
              <div className="audit-hero-content">
                <div>
                  <div className="gm-eyebrow">Audit Log</div>
                  <h2>System activity trail</h2>
                  <p>Review account, loan, authentication, and system events with cleaner filtering.</p>
                </div>
                <div className="audit-filter-panel">
                  <Form.Group>
                    <Form.Label>Category</Form.Label>
                    <Form.Select value={auditCategory} onChange={(e) => setAuditCategory(e.target.value)}>
                      {categoryOptions.map((category) => (
                        <option key={category}>{category}</option>
                      ))}
                    </Form.Select>
                  </Form.Group>
                  <Form.Group>
                    <Form.Label>Role</Form.Label>
                    <Form.Select value={auditRoleFilter} onChange={(e) => setAuditRoleFilter(e.target.value)}>
                      <option>All</option>
                      <option>GM</option>
                      <option>BOOKKEEPER</option>
                      <option>TREASURER</option>
                      <option>MEMBER</option>
                    </Form.Select>
                  </Form.Group>
                </div>
              </div>
            </Card.Body>
          </Card>

          <div className="audit-stat-grid">
            {auditStats.map((stat) => (
              <div className="audit-stat-tile" key={stat.label}>
                <span>{stat.label}</span>
                <strong>{stat.value}</strong>
                <small>{stat.note}</small>
              </div>
            ))}
          </div>

          <Card className="shadow-sm audit-list-card">
            <Card.Header className="audit-card-header">
              <div>
                <div className="gm-eyebrow">Events</div>
                <h3>Audit Entries</h3>
                <p>{auditCategory} category - {auditRoleFilter} role</p>
              </div>
              <span className="badge bg-light text-dark">{systemCount} system-level</span>
            </Card.Header>
            <Card.Body>
              {filteredAuditLogs.length === 0 ? (
                <div className="gm-empty-state">No logs found for the selected filters.</div>
              ) : (
                <div className="audit-list">
                  {filteredAuditLogs.map((entry, index) => {
                    const category = entry.category || entry.type || 'Uncategorized';
                    const actor = entry.user || entry.username || entry.actor || 'System';
                    const role = entry.role || 'Unknown role';
                    return (
                      <div className="audit-row" key={entry.id || `${entry.timestamp}-${index}`}>
                        <div className={`audit-row-icon ${getAuditTone(entry)}`}>
                          {String(category).charAt(0).toUpperCase() || 'A'}
                        </div>
                        <div className="audit-row-main">
                          <div className="audit-row-title">
                            <strong>{entry.action || 'Audit event'}</strong>
                            <span className="badge rounded-pill bg-light text-dark">{category}</span>
                          </div>
                          <p>{entry.description || entry.details || 'No details available.'}</p>
                          <small>{role} - {actor}</small>
                        </div>
                        <time>{formatAuditTime(entry.timestamp || entry.created_at)}</time>
                      </div>
                    );
                  })}
                </div>
              )}
            </Card.Body>
          </Card>
        </div>
      );
    };

    const renderSectionContent = () => {
      switch (gmSection) {
        case 'dashboard':
          return renderGMOverview();
        case 'loans':
          return renderLoansSection();
        case 'accounts':
          return renderAccountsSection();
        case 'system_logs':
          return renderAuditLogSection();
        case 'profile':
          return renderProfileSection();
        case 'reports': {
          if (activeSection === 'reports') return renderReportsSection();
          const loanReportCount = applications.length || 12;
          const approvalReportCount = applications.filter((app) => app.status === 'APPROVED').length || 10;
          const userActivityReportCount = auditLogs.filter((log) => {
            const category = log.category && log.category.toUpperCase();
            return category && (category.includes('LOGIN') || category.includes('PROFILE'));
          }).length || 3;
          const systemReportCount = auditLogs.filter((log) => log.category && log.category.toUpperCase().includes('SYSTEM')).length || 9;
          const recentReports = [
            { id: 1, name: 'Loan Application Report', type: 'Loan', generatedBy: 'GM (Admin)', date: '5/5/2026 10:30 AM', format: 'PDF' },
            { id: 2, name: 'Decision Summary Report', type: 'Approval', generatedBy: 'GM (Admin)', date: '5/5/2026 10:30 AM', format: 'Excel' },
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
                        <div className="report-stat-title">Decision Summary</div>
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
          if (activeSection === 'analytics') return renderAnalyticsSection();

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
          const getOverdueScheduleCount = (loan) => Number(loan.overdue_schedule_count || 0);
          const defaultReadyLoans = loans.filter((loan) => loan.status === 'ACTIVE' && getOverdueScheduleCount(loan) >= 3);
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
            overdue_schedules: getOverdueScheduleCount(loan),
            default_trigger: loan.default_trigger || 'Reached at least 3 overdue schedules',
            default_reason: loan.default_reason || 'Marked DEFAULTED after reaching the overdue schedule threshold.',
            status: loan.status,
            disbursed_at: loan.disbursed_at ? new Date(loan.disbursed_at).toLocaleDateString() : 'N/A',
          }));
          const defaultReadyLoanRows = defaultReadyLoans.map((loan) => ({
            id: loan.id,
            borrower: loan.user || loan.username || loan.application?.user || 'Unknown',
            amount: formatMoney(loan.principal),
            overdue_schedules: getOverdueScheduleCount(loan),
            default_trigger: loan.default_trigger || 'Reached at least 3 overdue schedules',
            default_reason: loan.default_reason || 'Will be marked DEFAULTED when the default check runs.',
            status: loan.status,
            disbursed_at: loan.disbursed_at ? new Date(loan.disbursed_at).toLocaleDateString() : 'N/A',
          }));
          const defaultReviewRows = [...defaultedLoanRows, ...defaultReadyLoanRows];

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
                    description: 'Shows the share of loans currently defaulted compared to total loan volume. A loan defaults after 3 overdue payment schedules.',
                    items: [
                      { label: 'Default rule', value: '3 overdue payment schedules' },
                      { label: 'Defaulted loans', value: defaultedLoanCount },
                      { label: 'Active loans at threshold', value: defaultReadyLoans.length },
                      { label: 'Total loans', value: loans.length },
                    ],
                    columns: [
                      { label: 'Loan ID', key: 'id' },
                      { label: 'Borrower', key: 'borrower' },
                      { label: 'Principal', key: 'amount' },
                      { label: 'Overdue Schedules', key: 'overdue_schedules' },
                      { label: 'Default Trigger', key: 'default_trigger' },
                      { label: 'Reason', key: 'default_reason' },
                      { label: 'Status', key: 'status' },
                      { label: 'Disbursed', key: 'disbursed_at' },
                    ],
                    rows: defaultReviewRows,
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
                    title: 'Forecast Cash Flow',
                    value: `₱${monthlyCollectionRate}`,
                    description: 'Forecast cash flow estimates scheduled monthly collections from active loans. It is based on current monthly due amounts and is not the same as confirmed payments received.',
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
                      <div className="analytics-label">Forecast Cash Flow</div>
                      <div className="analytics-value">₱{monthlyCollectionRate}</div>
                      <div className="analytics-note">Scheduled monthly collections</div>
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
                    <Card.Header><strong>Forecast Cash Flow (6 Months)</strong></Card.Header>
                    <Card.Body>
                      <ListGroup variant="flush">
                        <ListGroup.Item className="d-flex justify-content-between">
                          <span>Forecast Scheduled Collections</span>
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
                    <Card.Title>Forecast Cash Flow</Card.Title>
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
                        <div className="text-muted small mb-2">Expected Monthly Collections</div>
                        <div style={{ fontSize: '2rem', fontWeight: 'bold', color: '#667eea' }} className="mb-3">
                          ₱{expectedCashFlow}
                        </div>
                        <div className="small text-muted">Scheduled collections from active loans, not confirmed received cash</div>
                      </Col>
                      <Col md={6}>
                        <div className="text-muted small mb-2">6-Month Projection</div>
                        <div style={{ fontSize: '2rem', fontWeight: 'bold', color: '#28a745' }} className="mb-3">
                          ₱{projectedSixMonthFlow}
                        </div>
                        <div className="small text-muted">Monthly expected collections multiplied by 6</div>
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
            <Modal show={showBorrowerModal} onHide={() => { setShowBorrowerModal(false); setShowUserApproveConfirmModal(false); setShowPaymentConfirmModal(false); setPendingInstallmentPayment(null); setSelectedApplication(null); setSelectedBorrower(null); setEditingPayment(false); setTempAmountPaid(0); }} centered size="xl" className="gm-application-modal">
              <Modal.Header closeButton className="gm-application-modal-header">
                <Modal.Title className="gm-application-modal-title">
                  <span>{selectedApplication ? 'Loan Application Review' : 'User Profile'}</span>
                  {selectedApplication && <small>Application #{selectedApplication.id}</small>}
                </Modal.Title>
              </Modal.Header>
              <Modal.Body className="gm-application-modal-body">
                {selectedApplication ? (
                  <>
                    {(() => {
                      const summary = calculateLoanSummary(selectedApplication);
                      const score = getRiskScore(selectedApplication);
                      const riskLevel = getRiskLabel(score, selectedApplication.credit_rating);
                      const riskColor = getRiskColor(score, selectedApplication.credit_rating);
                      const amountPaid = parseFloat(applicationPayments[selectedApplication.id] || 0);
                      const isFullyPaid = summary.totalPayable > 0 && amountPaid >= summary.totalPayable;
                      const displayStatus = isFullyPaid ? 'COMPLETED' : selectedApplication.status;
                      const selectedApplicationDocuments = getApplicationDocuments(selectedApplication);
                      const purposeCategory = getPurposeCategory(selectedApplication.purpose);

                      return (
                        <div className="application-review-hero">
                          <div>
                            <div className="application-review-eyebrow">Applicant</div>
                            <h3>{selectedBorrower?.username || selectedApplication.borrower_name || 'Unknown borrower'}</h3>
                            <p>{selectedApplication.purpose || 'No purpose provided yet.'}</p>
                            <div className="application-review-meta">
                              <span>Category: {purposeCategory}</span>
                              <span>{selectedApplicationDocuments.length} supporting document{selectedApplicationDocuments.length === 1 ? '' : 's'}</span>
                            </div>
                          </div>
                          <div className="application-review-hero-metrics">
                            <div>
                              <span>Requested</span>
                              <strong>PHP {parseFloat(selectedApplication.amount_requested || 0).toFixed(2)}</strong>
                            </div>
                            <div>
                              <span>Total payable</span>
                              <strong>PHP {summary.totalPayable.toFixed(2)}</strong>
                            </div>
                            <div>
                              <span>Risk</span>
                              <strong style={{ color: riskColor }}>{riskLevel}</strong>
                            </div>
                            <span className={`badge rounded-pill application-status-pill ${displayStatus === 'PENDING' ? 'bg-warning text-dark' : displayStatus === 'APPROVED' || displayStatus === 'COMPLETED' ? 'bg-success' : 'bg-danger'}`}>
                              {displayStatus}
                            </span>
                          </div>
                        </div>
                      );
                    })()}

                    <Row className="gx-3 gy-3 mb-4 application-review-grid">
                      <Col md={6}>
                        <div className="application-review-card application-review-card-blue">
                          <h6 className="mb-3">Application Details</h6>
                          <div className="mb-2">
                            <div className="text-muted small">Amount Requested</div>
                            <div style={{ fontSize: '1.3rem', fontWeight: 'bold', color: '#667eea' }}>₱{parseFloat(selectedApplication.amount_requested || 0).toFixed(2)}</div>
                          </div>
                          <div className="mb-2">
                            <div className="text-muted small">Total Payable Amount</div>
                            <div style={{ fontSize: '1.15rem', fontWeight: 'bold', color: '#28a745' }}>
                              ₱{calculateLoanSummary(selectedApplication).totalPayable.toFixed(2)}
                            </div>
                          </div>
                          <div className="mb-2">
                            <div className="text-muted small">Purpose</div>
                            <div>{selectedApplication.purpose || 'N/A'}</div>
                          </div>
                          <div className="mb-2">
                            <div className="text-muted small">Purpose Category</div>
                            <div>{getPurposeCategory(selectedApplication.purpose)}</div>
                          </div>
                          <div className="mb-2">
                            <div className="text-muted small">Supporting Documents</div>
                            <div>{getApplicationDocuments(selectedApplication).length} attached</div>
                          </div>
                          <div className="mb-2">
                            <div className="text-muted small">Status</div>
                            {(() => {
                              const { totalPayable } = calculateLoanSummary(selectedApplication);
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
                        <div className="application-review-card application-review-card-violet">
                          <h6 className="mb-3">Applicant Profile</h6>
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

                    <Row className="gx-3 gy-3 mb-4 application-review-grid">
                      <Col md={6}>
                        <div className="application-review-card application-review-card-green">
                          <div className="mb-3 fw-semibold">Estimated Payment Summary</div>
                          {(() => {
                            const { interest, totalPayable, monthlyPayment, interestLabel } = calculateLoanSummary(selectedApplication);
                            const totalPayment = totalPayable;
                            return (
                              <>
                                <div className="mb-2 d-flex justify-content-between">
                                  <span className="text-muted">{interestLabel}</span>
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
                        <div className="application-review-card application-review-card-red">
                          <div className="mb-3 fw-semibold">Credit & Risk</div>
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

                    <div className="application-review-panel payment-review-panel">
                      <div className="mb-3 fw-semibold">
                        {selectedApplication.status === 'APPROVED' ? 'Payment Tracking' : 'Payment Tracking Locked'}
                      </div>
                      {(() => {
                        if (selectedApplication.status !== 'APPROVED') {
                          const lockedMessage = selectedApplication.status === 'PENDING'
                            ? 'Approve this application before recording payments or generating the installment due-date schedule.'
                            : 'Payment tracking is only available for approved loan applications.';
                          return (
                            <div className="payment-locked-state">
                              <div className="payment-tracker-eyebrow">Approval Required</div>
                              <h6>No payment schedule yet</h6>
                              <p>{lockedMessage}</p>
                              <div className="payment-locked-grid">
                                <div>
                                  <span>Application Status</span>
                                  <strong>{selectedApplication.status || 'N/A'}</strong>
                                </div>
                                <div>
                                  <span>Next Step</span>
                                  <strong>{selectedApplication.status === 'PENDING' ? 'Approve or reject' : 'Review decision'}</strong>
                                </div>
                              </div>
                            </div>
                          );
                        }
                        const summary = calculateLoanSummary(selectedApplication);
                        const { totalPayable } = summary;
                        const currentAmountPaid = parseFloat(applicationPayments[selectedApplication.id] || 0);
                        const duration = Math.max(1, parseInt(selectedApplication.duration_months ?? selectedApplication.duration ?? 12, 10) || 12);
                        const remainingBalance = totalPayable - currentAmountPaid;
                        const paymentPercentage = totalPayable > 0 ? Math.min(100, (currentAmountPaid / totalPayable) * 100) : 0;
                        const installmentAmounts = Array.from({ length: duration }).map((_, index) => (
                          summary.installmentSchedule[index]?.installment ?? (duration > 0 ? totalPayable / duration : 0)
                        ));
                        let paidInstallmentCount = 0;
                        let coveredAmount = 0;
                        installmentAmounts.forEach((installmentAmount) => {
                          if (coveredAmount + installmentAmount <= currentAmountPaid + 0.01) {
                            coveredAmount += installmentAmount;
                            paidInstallmentCount += 1;
                          }
                        });
                        const nextInstallmentNumber = Math.min(duration, paidInstallmentCount + 1);
                        const nextInstallmentAmount = paymentPercentage >= 100
                          ? 0
                          : installmentAmounts[nextInstallmentNumber - 1] ?? 0;
                        const nextPaymentTotal = Math.min(totalPayable, currentAmountPaid + nextInstallmentAmount);
                        const baseDate = selectedApplication.applied_at ? new Date(selectedApplication.applied_at) : (selectedApplication.created_at ? new Date(selectedApplication.created_at) : new Date());
                        const nextDueDate = new Date(baseDate.getTime());
                        nextDueDate.setMonth(nextDueDate.getMonth() + nextInstallmentNumber);
                        const isNextDueOverdue = paymentPercentage < 100 && new Date() > nextDueDate;
                        const paymentInputMax = nextInstallmentAmount;

                        return (
                          <>
                            <div className="payment-tracker-header">
                              <div>
                                <div className="payment-tracker-eyebrow">Collection Progress</div>
                                <h6>Payment Tracking</h6>
                                <p>Review recorded payments and update the total paid amount after confirming a payment.</p>
                              </div>
                              <span className={`badge rounded-pill ${paymentPercentage >= 100 ? 'bg-success' : isNextDueOverdue ? 'bg-danger' : 'bg-primary'}`}>
                                {paymentPercentage >= 100 ? 'Fully Paid' : isNextDueOverdue ? 'Needs Follow-up' : 'On Schedule'}
                              </span>
                            </div>

                            <div className="payment-tracker-progress">
                              <div className="payment-tracker-progress-top">
                                <span>{paymentPercentage.toFixed(1)}% paid</span>
                                <strong>PHP {currentAmountPaid.toFixed(2)} / PHP {totalPayable.toFixed(2)}</strong>
                              </div>
                              <div className="payment-tracker-bar" aria-label="Payment progress">
                                <div
                                  style={{
                                    width: `${paymentPercentage}%`,
                                    backgroundColor: paymentPercentage >= 100 ? '#16a34a' : isNextDueOverdue ? '#dc2626' : '#2563eb',
                                  }}
                                />
                              </div>
                            </div>

                            <Row className="gx-3 gy-3 mb-3 payment-tracker-summary">
                              <Col md={4}>
                                <div className="payment-tracker-stat">
                                  <span>Recorded paid</span>
                                  <strong>PHP {currentAmountPaid.toFixed(2)}</strong>
                                  <small>{paidInstallmentCount} of {duration} installments covered</small>
                                </div>
                              </Col>
                              <Col md={4}>
                                <div className="payment-tracker-stat">
                                  <span>Remaining balance</span>
                                  <strong className={remainingBalance > 0 ? 'payment-danger' : 'payment-good'}>PHP {Math.max(0, remainingBalance).toFixed(2)}</strong>
                                  <small>Total payable: PHP {totalPayable.toFixed(2)}</small>
                                </div>
                              </Col>
                              <Col md={4}>
                                <div className="payment-tracker-stat">
                                  <span>Next expected due</span>
                                  <strong>{paymentPercentage >= 100 ? 'Complete' : nextDueDate.toLocaleDateString()}</strong>
                                  <small>{paymentPercentage >= 100 ? 'No remaining installment' : `Installment ${nextInstallmentNumber} of ${duration}`}</small>
                                </div>
                              </Col>
                            </Row>

                            <Row className="gx-3 mb-3 payment-entry-row">
                              <Col md={6}>
                                <div className="mb-2 d-flex justify-content-between align-items-center">
                                  <span className="text-muted">Recorded Paid Amount:</span>
                                  {editingPayment ? (
                                    <div className="payment-edit-inline">
                                      <span className="payment-edit-mode-label">
                                        Exact next installment only
                                      </span>
                                      <Form.Control
                                        type="number"
                                        size="sm"
                                        value={nextInstallmentAmount.toFixed(2)}
                                        onChange={(e) => {
                                          const nextValue = parseFloat(e.target.value) || 0;
                                          setTempAmountPaid(Math.min(Math.max(0, nextValue), paymentInputMax));
                                        }}
                                        readOnly
                                        step="0.01"
                                        min="0"
                                        max={paymentInputMax.toFixed(2)}
                                        style={{ width: '140px' }}
                                      />
                                      <Button 
                                        size="sm" 
                                        variant="success"
                                        onClick={() => {
                                          const paymentToSave = nextPaymentTotal;
                                          openInstallmentPaymentConfirm({
                                            applicationId: selectedApplication.id,
                                            borrower: selectedBorrower?.username || selectedApplication.user || selectedApplication.username || 'Unknown',
                                            installmentNumber: nextInstallmentNumber,
                                            amount: nextInstallmentAmount,
                                            currentAmountPaid,
                                            totalAfterPayment: paymentToSave,
                                            remainingAfterPayment: Math.max(0, totalPayable - paymentToSave),
                                            dueDate: nextDueDate,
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
                                        variant="primary"
                                        disabled={remainingBalance <= 0 || nextInstallmentAmount <= 0}
                                        onClick={() => {
                                          const paymentToSave = nextPaymentTotal;
                                          openInstallmentPaymentConfirm({
                                            applicationId: selectedApplication.id,
                                            borrower: selectedBorrower?.username || selectedApplication.user || selectedApplication.username || 'Unknown',
                                            installmentNumber: nextInstallmentNumber,
                                            amount: nextInstallmentAmount,
                                            currentAmountPaid,
                                            totalAfterPayment: paymentToSave,
                                            remainingAfterPayment: Math.max(0, totalPayable - paymentToSave),
                                            dueDate: nextDueDate,
                                          });
                                        }}
                                      >
                                        Record Exact Installment
                                      </Button>
                                    </div>
                                  )}
                                </div>
                                <div className="payment-exact-installment-box">
                                  <span>Next installment required</span>
                                  <strong>PHP {nextInstallmentAmount.toFixed(2)}</strong>
                                  <small>Payments must match this installment exactly. Partial or extra amounts are not accepted.</small>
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
                                <div className="payment-schedule-header">
                                  <div>
                                    <strong>Installment Schedule</strong>
                                    <span>Expected monthly coverage based on the loan duration.</span>
                                  </div>
                                  <span>{duration} months</span>
                                </div>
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
                                      const due = new Date(baseDate.getTime());
                                      due.setMonth(due.getMonth() + installmentNumber);
                                      const installmentAmount = summary.installmentSchedule[idx]?.installment ?? (duration > 0 ? totalPayable / duration : 0);
                                      const expectedPercent = Math.min(100, Math.round((installmentNumber / duration) * 100));
                                      const paidInstallments = Math.floor(currentAmountPaid / (installmentAmount || 1));
                                      const status = installmentNumber <= paidInstallments ? 'Paid' : (new Date() > due ? 'Overdue' : 'Upcoming');
                                      const badgeClass = status === 'Paid' ? 'bg-success' : status === 'Overdue' ? 'bg-danger' : 'bg-secondary';
                                      return (
                                        <tr key={idx} className={installmentNumber === nextInstallmentNumber && paymentPercentage < 100 ? 'next-installment-row' : ''}>
                                          <td>{installmentNumber}</td>
                                          <td>{due.toLocaleDateString()}</td>
                                          <td>₱{installmentAmount.toFixed(2)}</td>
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

                    <div className="application-review-panel document-review-panel mt-4">
                      <div className="mb-3 fw-semibold">Supporting Documents</div>
                      {(() => {
                        const filteredDocs = getApplicationDocuments(selectedApplication);
                        if (filteredDocs.length === 0) {
                          return <div className="text-muted">No supporting documents attached to this application.</div>;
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
                    <div className="user-review-panel mt-3">
                      <div>
                        <div className="gm-eyebrow">Review Checklist</div>
                        <h6>Approve after profile review</h6>
                        <p>Confirm the member profile, valid IDs, and terms status before approving account verification.</p>
                      </div>
                      <div className="user-review-checks">
                        <span className={selectedBorrower.terms_accepted_at && selectedBorrower.terms_version === CURRENT_TERMS_VERSION ? 'complete' : 'pending'}>
                          {selectedBorrower.terms_accepted_at && selectedBorrower.terms_version === CURRENT_TERMS_VERSION ? 'Terms accepted' : 'Terms not accepted'}
                        </span>
                        <span className={(selectedBorrower.credentials || []).filter((doc) => doc.type === 'VALID_ID').length >= 2 ? 'complete' : 'pending'}>
                          {(selectedBorrower.credentials || []).filter((doc) => doc.type === 'VALID_ID').length}/2 valid IDs
                        </span>
                        <span className={selectedBorrower.is_active ? 'complete' : 'pending'}>
                          {selectedBorrower.is_active ? 'Login active' : 'Login disabled'}
                        </span>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="text-center text-muted">Borrower details not available.</div>
                )}
              </Modal.Body>
              <Modal.Footer className="gm-application-modal-footer">
                {selectedApplication?.status === 'PENDING' && (
                  <div className="application-decision-actions">
                    <Button
                      variant="outline-danger"
                      onClick={async () => {
                        await rejectLoan(selectedApplication.id);
                      }}
                    >
                      Reject Application
                    </Button>
                    <Button
                      style={{ backgroundColor: '#16a34a', borderColor: '#16a34a', color: '#ffffff', fontWeight: 800 }}
                      onClick={() => setShowApproveConfirmModal(true)}
                    >
                      Approve Loan
                    </Button>
                  </div>
                )}
                {!selectedApplication && selectedBorrower && ['PENDING', 'PENDING_VERIFICATION', 'AWAITING_APPROVAL'].includes(String(selectedBorrower.verification_status || selectedBorrower.status || '').toUpperCase()) && (
                  <div className="application-decision-actions">
                    <Button
                      style={{ backgroundColor: '#16a34a', borderColor: '#16a34a', color: '#ffffff', fontWeight: 800 }}
                      onClick={() => setShowUserApproveConfirmModal(true)}
                    >
                      Approve After Review
                    </Button>
                  </div>
                )}
                <Button variant="secondary" onClick={() => { setShowBorrowerModal(false); setShowUserApproveConfirmModal(false); setShowPaymentConfirmModal(false); setPendingInstallmentPayment(null); setSelectedApplication(null); setSelectedBorrower(null); setEditingPayment(false); setTempAmountPaid(0); }}>
                  Close
                </Button>
              </Modal.Footer>
            </Modal>
            <Modal
              show={showPaymentConfirmModal}
              onHide={() => {
                if (!paymentConfirmSaving) {
                  setShowPaymentConfirmModal(false);
                  setPendingInstallmentPayment(null);
                }
              }}
              centered
              className="gm-approval-confirm-modal"
            >
              <Modal.Header closeButton={!paymentConfirmSaving}>
                <Modal.Title>Confirm Installment Payment</Modal.Title>
              </Modal.Header>
              <Modal.Body>
                {pendingInstallmentPayment ? (
                  <>
                    <Alert variant="info">
                      This will record exactly one installment. The amount must match the next unpaid schedule.
                    </Alert>
                    <div className="approval-confirm-summary">
                      <div>
                        <span>Borrower</span>
                        <strong>{pendingInstallmentPayment.borrower}</strong>
                      </div>
                      <div>
                        <span>Installment</span>
                        <strong>#{pendingInstallmentPayment.installmentNumber}</strong>
                      </div>
                      <div>
                        <span>Exact Amount</span>
                        <strong>PHP {pendingInstallmentPayment.amount.toFixed(2)}</strong>
                      </div>
                      <div>
                        <span>Due Date</span>
                        <strong>{pendingInstallmentPayment.dueDate.toLocaleDateString()}</strong>
                      </div>
                      <div>
                        <span>Paid After Recording</span>
                        <strong>PHP {pendingInstallmentPayment.totalAfterPayment.toFixed(2)}</strong>
                      </div>
                      <div>
                        <span>Remaining After</span>
                        <strong>PHP {pendingInstallmentPayment.remainingAfterPayment.toFixed(2)}</strong>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="text-muted">No installment payment selected.</div>
                )}
              </Modal.Body>
              <Modal.Footer>
                <Button
                  variant="outline-secondary"
                  disabled={paymentConfirmSaving}
                  onClick={() => {
                    setShowPaymentConfirmModal(false);
                    setPendingInstallmentPayment(null);
                  }}
                >
                  Review Again
                </Button>
                <Button
                  variant="primary"
                  disabled={paymentConfirmSaving || !pendingInstallmentPayment}
                  onClick={confirmInstallmentPayment}
                >
                  {paymentConfirmSaving ? 'Recording...' : 'Confirm Payment'}
                </Button>
              </Modal.Footer>
            </Modal>
            <Modal
              show={showUserApproveConfirmModal}
              onHide={() => !userApprovalSaving && setShowUserApproveConfirmModal(false)}
              centered
              className="gm-approval-confirm-modal"
            >
              <Modal.Header closeButton={!userApprovalSaving}>
                <Modal.Title>Confirm Account Approval</Modal.Title>
              </Modal.Header>
              <Modal.Body>
                {selectedBorrower ? (
                  <>
                    <Alert variant="warning">
                      Approving this account will mark the member verification as approved and allow normal account access.
                    </Alert>
                    <div className="approval-confirm-summary">
                      <div>
                        <span>User</span>
                        <strong>{selectedBorrower.username || 'Unknown'}</strong>
                      </div>
                      <div>
                        <span>Role</span>
                        <strong>{selectedBorrower.role || 'MEMBER'}</strong>
                      </div>
                      <div>
                        <span>Terms</span>
                        <strong>{selectedBorrower.terms_accepted_at && selectedBorrower.terms_version === CURRENT_TERMS_VERSION ? 'Accepted' : 'Not accepted'}</strong>
                      </div>
                      <div>
                        <span>Valid IDs</span>
                        <strong>{(selectedBorrower.credentials || []).filter((doc) => doc.type === 'VALID_ID').length}/2 uploaded</strong>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="text-muted">No user selected.</div>
                )}
              </Modal.Body>
              <Modal.Footer>
                <Button variant="outline-secondary" disabled={userApprovalSaving} onClick={() => setShowUserApproveConfirmModal(false)}>
                  Review Again
                </Button>
                <Button
                  variant="success"
                  disabled={userApprovalSaving || !selectedBorrower}
                  onClick={confirmApproveSelectedUser}
                >
                  {userApprovalSaving ? 'Approving...' : 'Confirm Account Approval'}
                </Button>
              </Modal.Footer>
            </Modal>
            <Modal
              show={showApproveConfirmModal}
              onHide={() => !approvalSaving && setShowApproveConfirmModal(false)}
              centered
              className="gm-approval-confirm-modal"
            >
              <Modal.Header closeButton={!approvalSaving}>
                <Modal.Title>Confirm Loan Approval</Modal.Title>
              </Modal.Header>
              <Modal.Body>
                {selectedApplication ? (
                  <>
                    <Alert variant="warning">
                      Approving this application will create an active loan, unlock payment tracking, and generate the borrower payment schedule.
                    </Alert>
                    <div className="approval-confirm-summary">
                      <div>
                        <span>Application</span>
                        <strong>#{selectedApplication.id}</strong>
                      </div>
                      <div>
                        <span>Borrower</span>
                        <strong>{selectedBorrower?.username || selectedApplication.user || selectedApplication.username || 'Unknown'}</strong>
                      </div>
                      <div>
                        <span>Requested</span>
                        <strong>PHP {parseFloat(selectedApplication.amount_requested || 0).toFixed(2)}</strong>
                      </div>
                      <div>
                        <span>Total Payable</span>
                        <strong>PHP {calculateLoanSummary(selectedApplication).totalPayable.toFixed(2)}</strong>
                      </div>
                      <div>
                        <span>Purpose</span>
                        <strong>{selectedApplication.purpose || 'N/A'}</strong>
                      </div>
                      <div>
                        <span>Documents</span>
                        <strong>{getApplicationDocuments(selectedApplication).length} attached</strong>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="text-muted">No application selected.</div>
                )}
              </Modal.Body>
              <Modal.Footer>
                <Button variant="outline-secondary" disabled={approvalSaving} onClick={() => setShowApproveConfirmModal(false)}>
                  Review Again
                </Button>
                <Button
                  variant="success"
                  disabled={approvalSaving || !selectedApplication}
                  onClick={confirmApproveSelectedApplication}
                >
                  {approvalSaving ? 'Approving...' : 'Confirm Approval'}
                </Button>
              </Modal.Footer>
            </Modal>
          </Col>
        </Row>
      </Container>
    );
  };

  if (role === 'MEMBER' && !memberProfileLoaded) {
    return (
      <div className="credential-gate">
        <Container>
          <Card className="shadow-sm credential-gate-card">
            <Card.Body>
              <div className="credential-gate-header mb-0">
                <div>
                  <div className="gm-eyebrow">Preparing Account</div>
                  <h2>Loading your member profile</h2>
                  <p>Checking your account requirements before opening the dashboard.</p>
                </div>
              </div>
            </Card.Body>
          </Card>
        </Container>
      </div>
    );
  }

  if (role === 'MEMBER' && !hasAcceptedCurrentTerms()) return renderTermsGate();

  if (role === 'MEMBER' && getValidIdCount() < 2 && !idGateBypassed) return renderValidIdGate();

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
