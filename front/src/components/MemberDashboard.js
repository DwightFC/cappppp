import React, { useEffect, useMemo, useState } from 'react';
import '../styles/MobileBottomNav.css';
import axios from 'axios';
import { Container, Row, Col, Card, Button, ListGroup, Form, Alert, Nav, InputGroup, Modal, Navbar, OverlayTrigger, Tooltip } from 'react-bootstrap';

const MemberDashboard = ({
  activeSection,
  setActiveSection,
  loans,
  applications,
  notifications,
  setNotifications,
  amount,
  setAmount,
  purpose,
  setPurpose,
  loanType,
  setLoanType,
  durationMonths,
  setDurationMonths,
  interestType,
  setInterestType,
  message,
  setMessage,
  showConfirmModal,
  setShowConfirmModal,
  profile,
  setProfile,
  profileMessage,
  setProfileMessage,
  newPassword,
  setNewPassword,
  confirmPassword,
  setConfirmPassword,
  currentPassword,
  setCurrentPassword,
  showPassword,
  setShowPassword,
  selectedLoan,
  setSelectedLoan,
  showLoanModal,
  setShowLoanModal,
  applicationPayments,
  setApplicationPayments,
  loanTypeLabels,
  handleLogout,
  username,
  password,
  navigate,
}) => {
  const memberSection = ['dashboard', 'my_loans', 'apply', 'payments', 'notifications', 'profile'].includes(activeSection) ? activeSection : 'dashboard';
  const [notificationFilter, setNotificationFilter] = useState('all');
  const [notificationActionId, setNotificationActionId] = useState(null);
  const [paymentHistory, setPaymentHistory] = useState([]);
  const [paymentHistoryLoading, setPaymentHistoryLoading] = useState(false);
  const [paymentHistoryError, setPaymentHistoryError] = useState('');
  const [paymentHistoryFilter, setPaymentHistoryFilter] = useState('all');
  const [loanFilter, setLoanFilter] = useState('all');
  const [paymentSchedules, setPaymentSchedules] = useState([]);
  const [paymentSchedulesLoading, setPaymentSchedulesLoading] = useState(false);
  const [paymentSchedulesError, setPaymentSchedulesError] = useState('');
  const [showGCashModal, setShowGCashModal] = useState(false);
  const [copyLinkStatus, setCopyLinkStatus] = useState('');
  const [showWalkthrough, setShowWalkthrough] = useState(false);
  const [walkthroughStep, setWalkthroughStep] = useState(0);
  const gcashPaymentLink = 'https://gcash.example.com/pay?invoice=UPCOMING-LOAN';
  const unreadNotificationCount = notifications.filter((notification) => !notification.is_read).length;
  const totalLoans = loans.length;
  const outstanding = loans.reduce((sum, loan) => sum + parseFloat(loan.principal || 0), 0);
  const pendingApps = applications.filter(app => app.status === 'PENDING');
  const recentLoans = loans.slice(0, 3);
  const interestRate = 1;

  const walkthroughSteps = useMemo(() => [
    {
      title: 'Welcome to LoanMoto',
      description: 'This quick tour will show you where to find loans, payments, notifications, and your profile settings.',
      section: 'dashboard',
      target: 'dashboard-nav',
    },
    {
      title: 'Dashboard Overview',
      description: 'Here you can see your active loans, outstanding balance, and pending applications at a glance.',
      section: 'dashboard',
      target: 'dashboard-summary',
    },
    {
      title: 'Quick Actions',
      description: 'Use the buttons to apply for a new loan, view your loans, or update your profile quickly.',
      section: 'dashboard',
      target: 'quick-actions',
    },
    {
      title: 'My Loans',
      description: 'Check loan details and status for each active loan from the My Loans tab.',
      section: 'my_loans',
      target: 'my-loans-nav',
    },
    {
      title: 'Payments',
      description: 'Make or review payments in the Payments tab to keep your account on track.',
      section: 'payments',
      target: 'payments-nav',
    },
    {
      title: 'Notifications',
      description: 'See important updates and reminders in the Notifications tab.',
      section: 'notifications',
      target: 'notifications-nav',
    },
    {
      title: 'Profile & Logout',
      description: 'Update your personal details here, and use the logout button from the profile tab when you want to sign out.',
      section: 'profile',
      target: 'profile-nav',
    },
  ], []);

  useEffect(() => {
    const walkthroughShown = localStorage.getItem('loanmoto_walkthrough_shown');
    if (!walkthroughShown) {
      setShowWalkthrough(true);
      setWalkthroughStep(0);
    }
  }, []);

  const completeWalkthrough = () => {
    localStorage.setItem('loanmoto_walkthrough_shown', 'true');
    setShowWalkthrough(false);
  };

  const startWalkthrough = () => {
    setWalkthroughStep(0);
    setActiveSection('dashboard');
    setShowWalkthrough(true);
  };

  const activeTourTarget = showWalkthrough ? walkthroughSteps[walkthroughStep]?.target : '';
  const getTourClass = (target) => (activeTourTarget === target ? 'tour-highlight active' : '');

  useEffect(() => {
    if (!showWalkthrough) return;
    const step = walkthroughSteps[walkthroughStep];
    if (!step) return;

    const scrollToTarget = () => {
      const element = document.querySelector(`.tour-target-${step.target}`);
      if (element) {
        element.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
      }
    };

    scrollToTarget();
    const timer = window.setTimeout(scrollToTarget, 100);
    return () => window.clearTimeout(timer);
  }, [walkthroughStep, showWalkthrough, walkthroughSteps]);

  const goToWalkthroughStep = (stepIndex) => {
    const nextStep = Math.max(0, Math.min(stepIndex, walkthroughSteps.length - 1));
    setWalkthroughStep(nextStep);
    const step = walkthroughSteps[nextStep];
    if (step?.section) {
      setActiveSection(step.section);
    }
  };

  const nextWalkthroughStep = () => {
    if (walkthroughStep + 1 < walkthroughSteps.length) {
      goToWalkthroughStep(walkthroughStep + 1);
    } else {
      completeWalkthrough();
    }
  };

  const prevWalkthroughStep = () => {
    if (walkthroughStep > 0) {
      goToWalkthroughStep(walkthroughStep - 1);
    }
  };

  const getRiskBand = (score, rating) => {
    if (score != null && Number.isFinite(Number(score))) {
      const numericScore = Number(score);
      if (numericScore >= 600) return 'LOW';
      if (numericScore >= 400) return 'MEDIUM';
      return 'HIGH';
    }

    if (rating) {
      const normalizedRating = String(rating).toUpperCase();
      if (normalizedRating === 'LOW') return 'LOW';
      if (normalizedRating === 'MEDIUM') return 'MEDIUM';
      if (normalizedRating === 'HIGH') return 'HIGH';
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

  const getNextDueScheduleForLoan = (loanId) => {
    const matchingSchedules = paymentSchedules
      .filter((schedule) => Number(schedule.loan?.id) === Number(loanId) && ['PENDING', 'OVERDUE'].includes(String(schedule.status).toUpperCase()) && parseFloat(schedule.amount_due || 0) > 0)
      .sort((a, b) => new Date(a.due_date) - new Date(b.due_date));

    return matchingSchedules[0] || null;
  };

  const getLoanNextDueSummary = (loan) => {
    const nextDueSchedule = getNextDueScheduleForLoan(loan.id);
    const dueDate = nextDueSchedule?.due_date || loan.next_payment_due_date;
    const amountDue = nextDueSchedule?.amount_due || loan.next_payment_amount_due;
    const status = nextDueSchedule?.status || loan.next_payment_status;

    if (!dueDate) {
      return null;
    }

    return {
      dueDate,
      amountDue,
      status,
    };
  };

  const calculateLoanProgress = (loan) => {
    const totalPayable = parseFloat(loan.total_payable || loan.principal || 0) || 0;
    const remainingBalance = Math.max(parseFloat(loan.remaining_balance || 0), 0);
    const paid = Math.max(totalPayable - remainingBalance, 0);
    const percentPaid = totalPayable > 0 ? Math.min(100, Math.round((paid / totalPayable) * 100)) : 0;
    return {
      totalPayable,
      remainingBalance,
      paid,
      percentPaid,
    };
  };

  const copyGCashLink = async () => {
    try {
      await navigator.clipboard.writeText(gcashPaymentLink);
      setCopyLinkStatus('Copied!');
      setTimeout(() => setCopyLinkStatus(''), 2000);
    } catch (err) {
      setCopyLinkStatus('Copy failed');
    }
  };

  const getLoanDeadlineLabel = (dueDate, status) => {
    if (!dueDate) return 'No deadline';
    const due = new Date(dueDate);
    const now = new Date();
    const msPerDay = 24 * 60 * 60 * 1000;
    const daysLeft = Math.ceil((due - now) / msPerDay);

    if (String(status).toUpperCase() === 'OVERDUE' || daysLeft < 0) {
      return { label: 'Overdue', variant: 'overdue' };
    }
    if (daysLeft <= 5) {
      return { label: `Due in ${daysLeft} day${daysLeft === 1 ? '' : 's'}`, variant: 'due-soon' };
    }
    return { label: `Due ${due.toLocaleDateString()}`, variant: 'on-track' };
  };

  const getLoanPreview = () => {
    const principal = parseFloat(amount) || 0;
    const duration = Math.min(Math.max(parseInt(durationMonths, 10) || 1, 1), 12);
    const monthlyRate = interestRate / 100;

    if (interestType === 'diminishing') {
      const monthlyPrincipal = duration > 0 ? principal / duration : 0;
      let remaining = principal;
      let totalInterest = 0;
      let firstPayment = 0;
      let lastPayment = 0;

      for (let month = 1; month <= duration; month += 1) {
        const interest = remaining * monthlyRate;
        const payment = monthlyPrincipal + interest;
        if (month === 1) firstPayment = payment;
        if (month === duration) lastPayment = payment;
        totalInterest += interest;
        remaining -= monthlyPrincipal;
      }

      const totalPayment = principal + totalInterest;
      const paymentPerInstallment = duration > 0 ? totalPayment / duration : 0;
      const interestPerInstallment = duration > 0 ? totalInterest / duration : 0;

      return {
        principal,
        duration,
        interestAmount: totalInterest,
        totalPayment,
        paymentPerInstallment,
        interestPerInstallment,
        firstPayment,
        lastPayment,
        scheduleLabel: 'Diminishing rate payments',
      };
    }

    const interestAmount = principal > 0 ? principal * monthlyRate * duration : 0;
    const totalPayment = principal + interestAmount;
    const paymentPerInstallment = duration > 0 ? totalPayment / duration : 0;
    const interestPerInstallment = duration > 0 ? interestAmount / duration : 0;

    return {
      principal,
      duration,
      interestAmount,
      totalPayment,
      paymentPerInstallment,
      interestPerInstallment,
      firstPayment: paymentPerInstallment,
      lastPayment: paymentPerInstallment,
      scheduleLabel: 'Flat rate payments',
    };
  };

  const openConfirmModal = (e) => {
    e.preventDefault();
    const amountNum = parseFloat(amount);
    if (Number.isNaN(amountNum) || amountNum <= 0) {
      setMessage('Please enter a valid amount greater than zero.');
      return;
    }
    if (amountNum < 1000 || amountNum > 20000) {
      setMessage('Loan amount must be between ₱1,000 and ₱20,000.');
      return;
    }
    setMessage('');
    setShowConfirmModal(true);
  };

  const confirmApplyForLoan = async () => {
    const amountNum = parseFloat(amount);
    try {
      await axios.post('http://localhost:8000/api/loans/applications/create/', {
        amount_requested: amountNum,
        loan_type: loanType,
        interest_type: interestType,
        purpose,
      }, { auth: { username, password } });
      setShowConfirmModal(false);
      setMessage('Loan application submitted successfully!');
      setAmount('');
      setPurpose('');
      setDurationMonths('12');
      const appsRes = await axios.get('http://localhost:8000/api/loans/applications/', { auth: { username, password } });
      const payments = {};
      appsRes.data.forEach((app) => {
        if (app.amount_paid) payments[app.id] = parseFloat(app.amount_paid);
      });
      setApplicationPayments(payments);
    } catch (err) {
      const errorMsg = err.response?.data?.detail || err.response?.data?.amount_requested?.[0] || err.response?.data?.purpose?.[0] || 'Failed to submit application.';
      if (err.response?.status === 401) {
        localStorage.removeItem('username');
        localStorage.removeItem('password');
        localStorage.removeItem('role');
        navigate('/login');
        return;
      }
      setMessage(errorMsg);
    }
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

  useEffect(() => {
    let isMounted = true;

    const fetchPaymentsData = async () => {
      if (!username || !password) {
        return;
      }

      setPaymentHistoryLoading(true);
      setPaymentHistoryError('');
      setPaymentSchedulesLoading(true);
      setPaymentSchedulesError('');

      try {
        const [paymentsResponse, schedulesResponse] = await Promise.all([
          axios.get('http://localhost:8000/api/payments/', { auth: { username, password } }),
          axios.get('http://localhost:8000/api/payments/schedules/', { auth: { username, password } }),
        ]);
        if (isMounted) {
          setPaymentHistory(paymentsResponse.data);
          setPaymentSchedules(schedulesResponse.data);
        }
      } catch (err) {
        if (isMounted) {
          setPaymentHistoryError('Unable to load payment history right now.');
          setPaymentSchedulesError('Unable to load upcoming payment information right now.');
        }
      } finally {
        if (isMounted) {
          setPaymentHistoryLoading(false);
          setPaymentSchedulesLoading(false);
        }
      }
    };

    fetchPaymentsData();

    return () => {
      isMounted = false;
    };
  }, [username, password]);

  const refreshNotifications = async () => {
    const res = await axios.get('http://localhost:8000/api/notifications/', { auth: { username, password } });
    setNotifications(res.data);
  };

  const markNotificationAsRead = async (notificationId) => {
    setNotificationActionId(notificationId);
    try {
      await axios.post(`http://localhost:8000/api/notifications/${notificationId}/read/`, {}, { auth: { username, password } });
      await refreshNotifications();
    } catch (err) {
      console.error(err);
    } finally {
      setNotificationActionId(null);
    }
  };

  const markAllNotificationsAsRead = async () => {
    setNotificationActionId('all');
    try {
      await axios.post('http://localhost:8000/api/notifications/mark-all-read/', {}, { auth: { username, password } });
      await refreshNotifications();
    } catch (err) {
      console.error(err);
    } finally {
      setNotificationActionId(null);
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
              <div className="d-flex align-items-center justify-content-between gap-2 flex-column flex-md-row mb-3">
                <div className="text-muted">
                  Your credit score reflects repayment history, loan performance, and account standing. Higher scores mean lower risk and better borrowing terms.
                </div>
                <OverlayTrigger
                  placement="top"
                  overlay={
                    <Tooltip>
                      Credit score is calculated from your verified profile, loan payment behavior, and account history. It helps the system assign a risk rating.
                    </Tooltip>
                  }
                >
                  <span className="info-tooltip-icon">i</span>
                </OverlayTrigger>
              </div>
              <div className="d-flex flex-wrap gap-2 mb-3">
                <div style={{ padding: '0.7rem 1rem', borderRadius: '12px', background: '#e6f4ea', color: '#206a40', fontSize: '0.85rem' }}>
                  <strong>600+</strong> Low risk
                </div>
                <div style={{ padding: '0.7rem 1rem', borderRadius: '12px', background: '#fff4e5', color: '#b9770e', fontSize: '0.85rem' }}>
                  <strong>400-599</strong> Medium risk
                </div>
                <div style={{ padding: '0.7rem 1rem', borderRadius: '12px', background: '#fde8e8', color: '#b02a37', fontSize: '0.85rem' }}>
                  <strong>0-399</strong> High risk
                </div>
              </div>
              <div className="mb-3">
                <div className="text-muted small mb-2">How to increase your score</div>
                <ul className="credit-score-tips">
                  <li>Pay installments on time to build stronger repayment history.</li>
                  <li>Keep your profile verified and personal details current.</li>
                  <li>Avoid missed or overdue payments when possible.</li>
                  <li>Finish loans responsibly to improve your overall rating.</li>
                </ul>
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

  const renderMyLoans = () => {
    const filteredLoans = loanFilter === 'all' ? loans : loans.filter((loan) => loan.status === loanFilter);
    const filteredCompleted = filteredLoans.filter((loan) => loan.status === 'COMPLETED');
    const filteredCurrent = filteredLoans.filter((loan) => loan.status !== 'COMPLETED');
    const showPendingApps = pendingApps.length > 0 && (loanFilter === 'all' || loanFilter === 'PENDING');
    const showCompletedSection = loanFilter === 'all' || loanFilter === 'COMPLETED';
    const showCurrentSection = loanFilter === 'all' || ['ACTIVE', 'PENDING'].includes(loanFilter);

    const currentSectionHeader = loanFilter === 'all'
      ? 'Current Loans'
      : loanFilter === 'ACTIVE'
        ? 'Active Loans'
        : loanFilter === 'PENDING'
          ? 'Pending Loans'
          : 'Current Loans';

    return (
      <>
        <div className="loan-filter-card mb-3">
          <div>
            <h3>My Loans</h3>
            <p className="loan-filter-hint">Select a status to narrow the loan list.</p>
          </div>
          <div className="loan-filter-tabs" role="tablist" aria-label="Loan status filter">
            {['all', 'ACTIVE', 'PENDING', 'COMPLETED'].map((status) => {
              const label = status === 'all' ? 'All' : status.charAt(0) + status.slice(1).toLowerCase();
              return (
                <button
                  key={status}
                  type="button"
                  className={`loan-filter-tab ${loanFilter === status ? 'active' : ''}`}
                  onClick={() => setLoanFilter(status)}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        {showPendingApps && (
          <Card className="mb-4 shadow-sm">
            <Card.Header>Pending Applications</Card.Header>
            <ListGroup variant="flush">
              {pendingApps.map((app) => (
                <ListGroup.Item key={app.id} className="loan-item" onClick={() => { setSelectedLoan(app); setShowLoanModal(true); }} style={{ cursor: 'pointer', transition: 'all 0.2s ease' }}>
                  App ID: {app.id} — Amount: ₱{app.amount_requested} — Type: {loanTypeLabels[app.loan_type] || 'Unknown'} — Purpose: {app.purpose || 'N/A'}
                </ListGroup.Item>
              ))}
            </ListGroup>
          </Card>
        )}

        {showCompletedSection && (
          <Card className="mb-4 shadow-sm">
            <Card.Header>{loanFilter === 'COMPLETED' ? 'Completed Loans' : 'Completed Loans'}</Card.Header>
            <ListGroup variant="flush">
              {filteredCompleted.length > 0 ? (
                filteredCompleted.map((loan) => {
                  const { percentPaid } = calculateLoanProgress(loan);
                  return (
                    <ListGroup.Item key={loan.id} onClick={() => { setSelectedLoan(loan); setShowLoanModal(true); }} style={{ cursor: 'pointer', transition: 'all 0.2s ease' }} className="loan-item">
                      <div>
                        <div><strong>Loan #{loan.id}</strong> — Completed</div>
                        <div className="text-muted">Type: {loanTypeLabels[loan.application?.loan_type] || 'N/A'} · Principal: ₱{loan.principal} · Total Paid: ₱{loan.total_payable || loan.principal}</div>
                        <div className="loan-progress-bar mt-3">
                          <div className="loan-progress-fill" style={{ width: `${percentPaid}%` }} />
                        </div>
                        <div className="loan-progress-meta">
                          <span className="loan-meta-label">{percentPaid}% paid</span>
                          <span className="loan-due-pill on-track">Completed</span>
                        </div>
                        {loan.disbursed_at && (
                          <div className="small text-muted">Disbursed: {new Date(loan.disbursed_at).toLocaleString()}</div>
                        )}
                      </div>
                    </ListGroup.Item>
                  );
                })
              ) : (
                <ListGroup.Item>No completed loans match the selected status.</ListGroup.Item>
              )}
            </ListGroup>
          </Card>
        )}

        {showCurrentSection && (
          <Card className="shadow-sm">
            <Card.Header>{currentSectionHeader}</Card.Header>
            <ListGroup variant="flush">
              {filteredCurrent.length === 0 ? (
                <ListGroup.Item>No loans match the selected status.</ListGroup.Item>
              ) : (
                filteredCurrent.map((loan) => {
                  const nextDueSummary = getLoanNextDueSummary(loan);
                  const deadlineInfo = getLoanDeadlineLabel(nextDueSummary?.dueDate, nextDueSummary?.status);
                  const { percentPaid } = calculateLoanProgress(loan);
                  return (
                    <ListGroup.Item key={loan.id} onClick={() => { setSelectedLoan(loan); setShowLoanModal(true); }} style={{ cursor: 'pointer', transition: 'all 0.2s ease' }} className="loan-item">
                      <div>
                        <div><strong>Loan #{loan.id}</strong> — Status: {loan.status}</div>
                        <div className="text-muted">Type: {loanTypeLabels[loan.application?.loan_type] || 'N/A'} · Principal: ₱{loan.principal}</div>
                        <div className="loan-progress-bar mt-3">
                          <div className="loan-progress-fill" style={{ width: `${percentPaid}%` }} />
                        </div>
                        <div className="loan-progress-meta">
                          <span className="loan-meta-label">{percentPaid}% paid</span>
                          <span className={`loan-due-pill ${deadlineInfo.variant}`}>{deadlineInfo.label}</span>
                        </div>
                        <div className="text-muted small">Next deadline: {nextDueSummary ? new Date(nextDueSummary.dueDate).toLocaleDateString() : 'N/A'}</div>
                        {loan.disbursed_at && (
                          <div className="small text-muted">Approved: {new Date(loan.disbursed_at).toLocaleString()}</div>
                        )}
                      </div>
                    </ListGroup.Item>
                  );
                })
              )}
            </ListGroup>
          </Card>
        )}
      </>
    );
  };

  const renderApplySection = () => {
    const {
      principal,
      duration,
      interestAmount,
      totalPayment,
      paymentPerInstallment,
      interestPerInstallment,
      firstPayment,
      lastPayment,
      scheduleLabel,
    } = getLoanPreview();

    return (
      <>
        <Card className="shadow-sm mb-4">
          <Card.Header>Apply for a Loan</Card.Header>
          <Card.Body>
            {message && <Alert variant={message.includes('success') ? 'success' : 'danger'}>{message}</Alert>}
            <Form onSubmit={openConfirmModal}>
              <Form.Group className="mb-3">
                <Form.Label>Amount Requested</Form.Label>
                <Form.Control type="number" min="1000" max="20000" step="0.01" placeholder="Enter between ₱1,000 and ₱20,000" value={amount} onChange={(e) => setAmount(e.target.value)} required />
                <Form.Text className="text-muted">Loan amount must be between <strong>₱1,000</strong> and <strong>₱20,000</strong>.</Form.Text>
              </Form.Group>
              <Form.Group className="mb-3">
                <Form.Label>Loan Type</Form.Label>
                <Form.Select value={loanType} onChange={(e) => setLoanType(e.target.value)}>
                  <option value="PERSONAL">Personal Loan</option>
                  <option value="EMERGENCY">Emergency Loan</option>
                  <option value="BUSINESS">Business Loan</option>
                </Form.Select>
                <Form.Text className="text-muted">Choose the loan type that best fits your need.</Form.Text>
              </Form.Group>
              <Form.Group className="mb-3">
                <Form.Label>Loan Term (months)</Form.Label>
                <Form.Select value={durationMonths} onChange={(e) => setDurationMonths(e.target.value)}>
                  {[...Array(12)].map((_, index) => {
                    const month = index + 1;
                    return <option key={month} value={month}>{month} month{month > 1 ? 's' : ''}</option>;
                  })}
                </Form.Select>
              </Form.Group>
              <Form.Group className="mb-3">
                <Form.Label>Interest Schedule</Form.Label>
                <Form.Select value={interestType} onChange={(e) => setInterestType(e.target.value)}>
                  <option value="flat">1% monthly flat rate</option>
                  <option value="diminishing">1% monthly diminishing rate</option>
                </Form.Select>
              </Form.Group>
              <Form.Group className="mb-3">
                <Form.Label>Purpose</Form.Label>
                <Form.Control as="textarea" rows={3} value={purpose} onChange={(e) => setPurpose(e.target.value)} />
              </Form.Group>
              <Card className="mb-3 bg-light">
                <Card.Body>
                  <Card.Title className="h6">Estimated payment summary</Card.Title>
                  <div className="mb-3 text-muted">{scheduleLabel}</div>
                  <Row>
                    <Col xs={6} className="mb-2">
                      <div className="text-muted">Interest Rate</div>
                      <div><strong>{interestRate}%</strong></div>
                    </Col>
                    <Col xs={6} className="mb-2">
                      <div className="text-muted">Loan Length</div>
                      <div><strong>{duration} months</strong></div>
                    </Col>
                  </Row>
                  <Row>
                    <Col xs={6} className="mb-2">
                      <div className="text-muted">Total Interest</div>
                      <div><strong>₱{interestAmount.toFixed(2)}</strong></div>
                    </Col>
                    <Col xs={6} className="mb-2">
                      <div className="text-muted">Total Payment</div>
                      <div><strong>₱{totalPayment.toFixed(2)}</strong></div>
                    </Col>
                  </Row>
                  <Row>
                    <Col xs={6} className="mb-2">
                      <div className="text-muted">Average payment / month</div>
                      <div><strong>₱{paymentPerInstallment.toFixed(2)}</strong></div>
                    </Col>
                    <Col xs={6} className="mb-2">
                      <div className="text-muted">Interest / payment</div>
                      <div><strong>₱{interestPerInstallment.toFixed(2)}</strong></div>
                    </Col>
                  </Row>
                  {interestType === 'diminishing' && (
                    <Row>
                      <Col xs={6} className="mb-2">
                        <div className="text-muted">First payment</div>
                        <div><strong>₱{firstPayment.toFixed(2)}</strong></div>
                      </Col>
                      <Col xs={6} className="mb-2">
                        <div className="text-muted">Final payment</div>
                        <div><strong>₱{lastPayment.toFixed(2)}</strong></div>
                      </Col>
                    </Row>
                  )}
                </Card.Body>
              </Card>
              <Button variant="primary" type="submit" style={{ backgroundColor: '#9A56BC', borderColor: '#9A56BC' }}>Submit</Button>
            </Form>
          </Card.Body>
        </Card>

        <Modal show={showConfirmModal} onHide={() => setShowConfirmModal(false)} centered>
          <Modal.Header closeButton>
            <Modal.Title>Confirm Loan Application</Modal.Title>
          </Modal.Header>
          <Modal.Body>
            <p>Please confirm the details before submitting your loan application.</p>
            <ListGroup variant="flush">
              <ListGroup.Item><strong>Amount Requested:</strong> ₱{principal.toFixed(2)}</ListGroup.Item>
              <ListGroup.Item><strong>Loan Type:</strong> {loanTypeLabels[loanType]}</ListGroup.Item>
              <ListGroup.Item><strong>Loan Term:</strong> {duration} months</ListGroup.Item>
              <ListGroup.Item><strong>Interest Schedule:</strong> {scheduleLabel}</ListGroup.Item>
              <ListGroup.Item><strong>Interest Rate:</strong> {interestRate}%</ListGroup.Item>
              <ListGroup.Item><strong>Total Interest:</strong> ₱{interestAmount.toFixed(2)}</ListGroup.Item>
              <ListGroup.Item><strong>Total Payment:</strong> ₱{totalPayment.toFixed(2)}</ListGroup.Item>
              <ListGroup.Item><strong>Average payment / month:</strong> ₱{paymentPerInstallment.toFixed(2)}</ListGroup.Item>
              {interestType === 'diminishing' && (
                <>
                  <ListGroup.Item><strong>First payment:</strong> ₱{firstPayment.toFixed(2)}</ListGroup.Item>
                  <ListGroup.Item><strong>Final payment:</strong> ₱{lastPayment.toFixed(2)}</ListGroup.Item>
                </>
              )}
              <ListGroup.Item><strong>Interest / payment:</strong> ₱{interestPerInstallment.toFixed(2)}</ListGroup.Item>
              <ListGroup.Item><strong>Purpose:</strong> {purpose || 'N/A'}</ListGroup.Item>
            </ListGroup>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" onClick={() => setShowConfirmModal(false)}>Cancel</Button>
            <Button variant="primary" onClick={confirmApplyForLoan} style={{ backgroundColor: '#9A56BC', borderColor: '#9A56BC' }}>Confirm</Button>
          </Modal.Footer>
        </Modal>
      </>
    );
  };

  const renderNotificationsSection = () => (
    <Card className="shadow-sm">
      <Card.Header className="d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center gap-3">
        <div>
          <div className="d-flex align-items-center gap-2 flex-wrap">
            <span>Notifications</span>
            <span className="badge bg-primary">{notifications.filter((notification) => !notification.is_read).length} unread</span>
            <span className="badge bg-secondary">{notifications.length} total</span>
          </div>
          <div className="text-muted small mt-1">Track account updates, approvals, reminders, and payment notices here.</div>
        </div>
        <Button
          size="sm"
          variant="outline-primary"
          style={{ borderColor: '#9A56BC', color: '#9A56BC' }}
          onClick={markAllNotificationsAsRead}
          disabled={notifications.every((notification) => notification.is_read) || notificationActionId === 'all'}
        >
          {notificationActionId === 'all' ? 'Updating...' : 'Mark all as read'}
        </Button>
      </Card.Header>
      <Card.Body>
        <Row className="mb-3 g-2">
          <Col md={6} lg={4}>
            <Form.Select value={notificationFilter} onChange={(e) => setNotificationFilter(e.target.value)}>
              <option value="all">All notifications</option>
              <option value="unread">Unread only</option>
              <option value="read">Read only</option>
            </Form.Select>
          </Col>
        </Row>
        {notifications.length === 0 ? (
          <div className="text-center py-5">
            <h5>No notifications yet</h5>
            <p className="mb-0">When your loan is approved, payment reminders are created, or other important updates happen, they will appear here and be sent by SMS.</p>
          </div>
        ) : (
          <ListGroup variant="flush">
            {notifications
              .filter((notification) => {
                if (notificationFilter === 'unread') return !notification.is_read;
                if (notificationFilter === 'read') return notification.is_read;
                return true;
              })
              .map((notification) => (
              <ListGroup.Item
                key={notification.id}
                className={`notification-item ${notification.is_read ? 'notification-read' : 'notification-unread'}`}
                style={{ borderLeft: notification.is_read ? '4px solid #dee2e6' : '4px solid #9A56BC' }}
              >
                <div className="d-flex justify-content-between align-items-start gap-3">
                  <div>
                    <div className="d-flex align-items-center gap-2 mb-1 flex-wrap">
                      <div className="fw-semibold">{notification.type.replace(/_/g, ' ')}</div>
                      <span className={`badge rounded-pill ${notification.is_read ? 'bg-light text-dark' : 'bg-primary'}`}>
                        {notification.is_read ? 'Read' : 'Unread'}
                      </span>
                    </div>
                    <div>{notification.message}</div>
                  </div>
                  <div className="text-end">
                    <small className="text-muted d-block mb-2">{new Date(notification.created_at).toLocaleString()}</small>
                    {!notification.is_read && (
                      <Button
                        size="sm"
                        variant="outline-secondary"
                        onClick={() => markNotificationAsRead(notification.id)}
                        disabled={notificationActionId === notification.id}
                      >
                        {notificationActionId === notification.id ? 'Saving...' : 'Mark read'}
                      </Button>
                    )}
                  </div>
                </div>
              </ListGroup.Item>
            ))}
          </ListGroup>
        )}
      </Card.Body>
    </Card>
  );

  const renderPaymentsSection = () => (
    <>
      {(() => {
        const upcomingSchedules = [...paymentSchedules]
          .filter((schedule) => ['PENDING', 'OVERDUE'].includes(schedule.status) && parseFloat(schedule.amount_due || 0) > 0)
          .sort((a, b) => new Date(a.due_date) - new Date(b.due_date));
        const nextSchedule = upcomingSchedules[0];
        const pendingCount = upcomingSchedules.filter((schedule) => schedule.status === 'PENDING').length;
        const overdueCount = upcomingSchedules.filter((schedule) => schedule.status === 'OVERDUE').length;
        const nextScheduleLoanProgress = nextSchedule?.loan ? calculateLoanProgress(nextSchedule.loan) : { percentPaid: 0 };

        return (
          <Card className="shadow-sm mb-4">
            <Card.Header className="d-flex justify-content-between align-items-center flex-wrap gap-2">
              <div>
                <div className="d-flex align-items-center gap-2 flex-wrap">
                  <span>Next Payment Due</span>
                  {nextSchedule && (
                    <span className={`badge rounded-pill ${nextSchedule.status === 'OVERDUE' ? 'bg-danger' : 'bg-warning text-dark'}`}>
                      {nextSchedule.status === 'OVERDUE' ? 'Overdue' : 'Upcoming'}
                    </span>
                  )}
                </div>
                <div className="text-muted small mt-1">A quick view of the nearest scheduled payment for your loans.</div>
              </div>
              <div className="d-flex align-items-center gap-3 flex-wrap">
                <div className="d-flex align-items-center gap-2">
                  <span className="badge bg-secondary">{pendingCount} pending</span>
                  <OverlayTrigger
                    placement="top"
                    overlay={
                      <Tooltip>
                        Pending = scheduled installments not yet paid.
                      </Tooltip>
                    }
                  >
                    <span className="info-tooltip-icon">i</span>
                  </OverlayTrigger>
                </div>
                {overdueCount > 0 && (
                  <div className="d-flex align-items-center gap-2">
                    <span className="badge bg-danger">{overdueCount} overdue</span>
                    <OverlayTrigger
                      placement="top"
                      overlay={
                        <Tooltip>
                          Overdue = payment date has passed and is still unpaid.
                        </Tooltip>
                      }
                    >
                      <span className="info-tooltip-icon">i</span>
                    </OverlayTrigger>
                  </div>
                )}
              </div>
            </Card.Header>
            <Card.Body>
              {paymentSchedulesLoading ? (
                <div className="text-center py-4 text-muted">Loading upcoming payment details...</div>
              ) : paymentSchedulesError ? (
                <Alert variant="warning" className="mb-0">{paymentSchedulesError}</Alert>
              ) : nextSchedule ? (
                <>
                  <Row className="g-3 align-items-stretch">
                    <Col lg={4}>
                      <div className="p-3 rounded bg-light h-100">
                        <div className="text-muted small">Due Date</div>
                        <div className="fw-semibold">{new Date(nextSchedule.due_date).toLocaleDateString()}</div>
                        <div className="text-muted small mt-3">Amount Due</div>
                        <div className="fw-semibold">₱{parseFloat(nextSchedule.amount_due || 0).toFixed(2)}</div>
                      </div>
                    </Col>
                    <Col lg={4}>
                      <div className="p-3 rounded bg-light h-100">
                        <div className="text-muted small">Loan Reference</div>
                        <div className="fw-semibold">Loan #{nextSchedule.loan?.id || 'N/A'}</div>
                        <div className="text-muted small mt-3">Loan Status</div>
                        <div className="fw-semibold">{nextSchedule.loan?.status || 'N/A'}</div>
                      </div>
                    </Col>
                    <Col lg={4}>
                      <div className="p-3 rounded bg-light h-100">
                        <div className="text-muted small">Schedule Status</div>
                        <div className="fw-semibold">{nextSchedule.status}</div>
                        <div className="text-muted small mt-3">Created</div>
                        <div className="fw-semibold">{nextSchedule.created_at ? new Date(nextSchedule.created_at).toLocaleDateString() : 'N/A'}</div>
                      </div>
                    </Col>
                  </Row>
                  {nextSchedule?.loan && (
                    <>
                      <Row className="mt-3">
                        <Col>
                          <div className="p-3 rounded bg-light payment-next-progress">
                            <div className="d-flex justify-content-between align-items-center gap-3 flex-wrap">
                              <div>
                                <div className="text-muted small">Loan payoff progress</div>
                                <div className="fw-semibold">{nextSchedule.loan?.application?.loan_type ? `${loanTypeLabels[nextSchedule.loan.application.loan_type] || 'Loan'} progress` : 'Loan progress'}</div>
                              </div>
                              <div className="fw-semibold text-end">{nextScheduleLoanProgress.percentPaid}% paid</div>
                            </div>
                            <div className="payment-progress-bar mt-3">
                              <div className="payment-progress-fill" style={{ width: `${nextScheduleLoanProgress.percentPaid}%` }} />
                            </div>
                          </div>
                        </Col>
                      </Row>
                      <Row className="mt-3">
                        <Col>
                          <Button variant="primary" onClick={() => setShowGCashModal(true)}>
                            Pay with GCash
                          </Button>
                        </Col>
                      </Row>
                    </>
                  )}
                </>
              ) : (
                <div className="text-center py-4">
                  <h5>No upcoming payments</h5>
                  <p className="mb-0">You currently have no pending payment schedules. Once a loan is active, the next due date will appear here.</p>
                </div>
              )}
            </Card.Body>
          </Card>
        );
      })()}

      <Row className="g-3 mb-4">
        <Col md={4}>
          <Card className="member-summary-card shadow-sm">
            <Card.Body>
              <Card.Title>Total Payments</Card.Title>
              <h3 style={{ color: '#9A56BC' }}>{paymentHistory.length}</h3>
            </Card.Body>
          </Card>
        </Col>
        <Col md={4}>
          <Card className="member-summary-card shadow-sm">
            <Card.Body>
              <Card.Title>Total Amount Paid</Card.Title>
              <h3 style={{ color: '#9A56BC' }}>₱{paymentHistory.reduce((sum, payment) => sum + parseFloat(payment.amount_paid || 0), 0).toFixed(2)}</h3>
            </Card.Body>
          </Card>
        </Col>
        <Col md={4}>
          <Card className="member-summary-card shadow-sm">
            <Card.Body>
              <Card.Title>Late Payments</Card.Title>
              <h3 style={{ color: '#9A56BC' }}>{paymentHistory.filter((payment) => payment.is_late).length}</h3>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      <Modal show={showGCashModal} onHide={() => setShowGCashModal(false)} centered>
        <Modal.Header closeButton>
          <Modal.Title>GCash Payment</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <p className="text-muted">Use the QR code or link below to complete your payment in GCash. This is a placeholder until the full integration is available.</p>
          <div className="gcash-qr-placeholder mb-3">
            <div className="gcash-qr-box">QR CODE</div>
          </div>
          <div className="d-flex flex-column gap-2">
            <div className="small text-muted">Payment link</div>
            <div className="gcash-link-box">
              <span className="gcash-link-text">{gcashPaymentLink}</span>
              <Button size="sm" variant="outline-secondary" onClick={copyGCashLink}>
                {copyLinkStatus || 'Copy'}
              </Button>
            </div>
          </div>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowGCashModal(false)}>
            Close
          </Button>
        </Modal.Footer>
      </Modal>

      <Modal show={showWalkthrough} onHide={completeWalkthrough} centered backdrop="static" keyboard={false}>
        <Modal.Header>
          <Modal.Title>{walkthroughSteps[walkthroughStep]?.title || 'Welcome to LoanMoto'}</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <p>{walkthroughSteps[walkthroughStep]?.description}</p>
          <div className="d-flex flex-wrap gap-2 mt-3">
            {walkthroughSteps.map((step, index) => (
              <button
                type="button"
                key={step.title}
                className={`btn btn-sm ${index === walkthroughStep ? 'btn-primary' : 'btn-outline-secondary'}`}
                onClick={() => goToWalkthroughStep(index)}
              >
                {index + 1}
              </button>
            ))}
          </div>
        </Modal.Body>
        <Modal.Footer className="justify-content-between">
          <Button variant="outline-secondary" onClick={completeWalkthrough}>Skip Tour</Button>
          <div className="d-flex gap-2">
            <Button variant="secondary" onClick={prevWalkthroughStep} disabled={walkthroughStep === 0}>
              Back
            </Button>
            <Button variant="primary" onClick={nextWalkthroughStep}>
              {walkthroughStep + 1 < walkthroughSteps.length ? 'Next' : 'Finish'}
            </Button>
          </div>
        </Modal.Footer>
      </Modal>

      <Card className="shadow-sm">
        <Card.Header className="d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center gap-3">
          <div>
            <div className="d-flex align-items-center gap-2 flex-wrap">
              <span>Payment History</span>
              <span className="badge bg-secondary">{paymentHistory.length} records</span>
            </div>
            <div className="text-muted small mt-1">Review every recorded payment, including the loan it was applied to and whether it was late.</div>
          </div>
          <Form.Select value={paymentHistoryFilter} onChange={(e) => setPaymentHistoryFilter(e.target.value)} style={{ maxWidth: '220px' }}>
            <option value="all">All payments</option>
            <option value="late">Late payments only</option>
            <option value="on-time">On-time payments only</option>
          </Form.Select>
        </Card.Header>
        <Card.Body>
          {paymentHistoryLoading ? (
            <div className="text-center py-5 text-muted">Loading payment history...</div>
          ) : paymentHistoryError ? (
            <Alert variant="warning" className="mb-0">{paymentHistoryError}</Alert>
          ) : paymentHistory.length === 0 ? (
            <div className="text-center py-5">
              <h5>No payments yet</h5>
              <p className="mb-0">When a payment is recorded for one of your loans, it will appear here with the amount, date, and remaining loan details.</p>
            </div>
          ) : (
            <ListGroup variant="flush">
              {paymentHistory
                .filter((payment) => {
                  if (paymentHistoryFilter === 'late') return payment.is_late;
                  if (paymentHistoryFilter === 'on-time') return !payment.is_late;
                  return true;
                })
                .map((payment) => {
                  const loan = payment.loan || {};
                  const paymentAmount = parseFloat(payment.amount_paid || 0);
                  const totalPayable = parseFloat(loan.total_payable || 0);
                  const remainingBalance = parseFloat(loan.remaining_balance || 0);
                  return (
                    <ListGroup.Item key={payment.id} className="mb-3 rounded border payment-history-item" style={{ borderLeft: payment.is_late ? '4px solid #dc3545' : '4px solid #28a745' }}>
                      <div className="d-flex justify-content-between align-items-start gap-3 flex-wrap">
                        <div>
                          <div className="d-flex align-items-center gap-2 flex-wrap mb-1">
                            <strong>Payment #{payment.id}</strong>
                            <span className={`badge rounded-pill ${payment.is_late ? 'bg-danger' : 'bg-success'}`}>
                              {payment.is_late ? 'Late' : 'On time'}
                            </span>
                            <span className="badge rounded-pill bg-light text-dark">
                              Loan #{loan.id || 'N/A'}
                            </span>
                          </div>
                          <div className="text-muted mb-1">Recorded by: {payment.recorded_by || 'System'}</div>
                          <div className="text-muted mb-1">Applied to: {loan.application?.user || username || 'You'}</div>
                          <div className="text-muted small">Payment date: {payment.payment_date ? new Date(payment.payment_date).toLocaleString() : 'N/A'}</div>
                        </div>
                        <div className="text-end">
                          <div style={{ fontSize: '1.4rem', fontWeight: 'bold', color: '#9A56BC' }}>₱{paymentAmount.toFixed(2)}</div>
                          <div className="text-muted small">Remaining balance: ₱{remainingBalance.toFixed(2)}</div>
                        </div>
                      </div>

                      <Row className="g-3 mt-3">
                        <Col md={4}>
                          <div className="small text-muted">Principal</div>
                          <div className="fw-semibold">₱{parseFloat(loan.principal || 0).toFixed(2)}</div>
                        </Col>
                        <Col md={4}>
                          <div className="small text-muted">Total Payable</div>
                          <div className="fw-semibold">₱{totalPayable.toFixed(2)}</div>
                        </Col>
                        <Col md={4}>
                          <div className="small text-muted">Loan Status</div>
                          <div className="fw-semibold">{loan.status || 'N/A'}</div>
                        </Col>
                      </Row>
                    </ListGroup.Item>
                  );
                })}
            </ListGroup>
          )}
        </Card.Body>
      </Card>
    </>
  );

  const renderSectionContent = () => {
    switch (memberSection) {
      case 'my_loans':
        return renderMyLoans();
      case 'apply':
        return renderApplySection();
      case 'payments':
        return renderPaymentsSection();
      case 'notifications':
        return renderNotificationsSection();
      case 'profile':
        return renderProfileSection();
      default:
        return (
          <>
            <Row className={`g-3 mb-4 tour-target-dashboard-summary ${getTourClass('dashboard-summary')}`}>
              <Col xs={6} lg={4}>
                <Card className="member-summary-card shadow-sm">
                  <Card.Body>
                    <Card.Title>Total Active Loans</Card.Title>
                    <h3 style={{ color: '#9A56BC' }}>{totalLoans}</h3>
                  </Card.Body>
                </Card>
              </Col>
              <Col xs={6} lg={4}>
                <Card className="member-summary-card shadow-sm">
                  <Card.Body>
                    <Card.Title>Outstanding Balance</Card.Title>
                    <h3 style={{ color: '#9A56BC' }}>₱{outstanding.toFixed(2)}</h3>
                  </Card.Body>
                </Card>
              </Col>
              <Col xs={6} lg={4}>
                <Card className="member-summary-card shadow-sm">
                  <Card.Body>
                    <Card.Title>Pending Applications</Card.Title>
                    <h3 style={{ color: '#9A56BC' }}>{pendingApps.length}</h3>
                  </Card.Body>
                </Card>
              </Col>
            </Row>
            <Row className="g-3 align-items-end">
              <Col xs={12} xl={7} className="order-2 order-xl-1">
                <Card className="shadow-sm">
                  <Card.Header>Recent Loans</Card.Header>
                  <ListGroup variant="flush">
                    {recentLoans.length === 0 && <ListGroup.Item>No recent loans.</ListGroup.Item>}
                    {recentLoans.map((loan) => (
                      <ListGroup.Item key={loan.id} className="d-flex justify-content-between align-items-center loan-item" onClick={() => { setSelectedLoan(loan); setShowLoanModal(true); }} style={{ cursor: 'pointer', transition: 'all 0.2s ease' }}>
                        <div>
                          <div><strong>Loan #{loan.id}</strong></div>
                          <div className="text-muted">Principal: ₱{loan.principal} · Status: {loan.status}</div>
                        </div>
                        <span className={`badge rounded-pill status-badge ${loan.status === 'ACTIVE' ? 'bg-success' : loan.status === 'DEFAULTED' ? 'bg-danger' : 'bg-secondary'}`}>
                          {loan.status}
                        </span>
                      </ListGroup.Item>
                    ))}
                  </ListGroup>
                </Card>
              </Col>
              <Col xs={12} xl={5} className={`order-1 order-xl-2 tour-target-quick-actions ${getTourClass('quick-actions')}`}>
                <Card className="shadow-sm h-100 quick-actions-card">
                  <Card.Header>Quick Actions</Card.Header>
                  <Card.Body className="d-flex flex-column justify-content-end">
                    <Button variant="outline-primary" className="w-100 mb-2 quick-action-btn quick-action-btn-primary" onClick={() => setActiveSection('apply')}>
                      Apply for New Loan
                    </Button>
                    <Button variant="outline-secondary" className="w-100 mb-2 quick-action-btn" onClick={() => setActiveSection('my_loans')}>
                      View My Loans
                    </Button>
                    <Button variant="outline-secondary" className="w-100 quick-action-btn" onClick={() => setActiveSection('profile')}>
                      Update Profile
                    </Button>
                  </Card.Body>
                </Card>
              </Col>
            </Row>
          </>
        );
    }
  };

  return (
    <div className="member-dashboard">
      <div className="mobile-top-bar d-lg-none">
        <div className="mobile-top-bar__label">{memberSection === 'dashboard' ? 'Dashboard' : memberSection === 'my_loans' ? 'My Loans' : memberSection === 'apply' ? 'Apply' : memberSection === 'payments' ? 'Payments' : memberSection === 'notifications' ? 'Notifications' : 'Profile'}</div>
        {memberSection === 'dashboard' && (
          <button
            type="button"
            className="mobile-top-bar__tour"
            onClick={startWalkthrough}
          >
            Take tour
          </button>
        )}
        {memberSection === 'profile' && (
          <button type="button" className="mobile-top-bar__logout" onClick={handleLogout}>
            Logout
          </button>
        )}
      </div>
      <Navbar expand="lg" className="member-navbar sticky-top">
        <Container fluid style={{ paddingLeft: '0', paddingRight: '0' }}>
          <Navbar.Brand>LoanMoto Dashboard</Navbar.Brand>
          <Navbar.Toggle aria-controls="basic-navbar-nav" />
          <Navbar.Collapse id="basic-navbar-nav">
            <Nav className="me-auto mobile-nav-icons">
              <Nav.Link active={memberSection === 'dashboard'} onClick={() => setActiveSection('dashboard')} className={`tour-target-dashboard-nav ${memberSection === 'dashboard' ? 'active' : ''} ${getTourClass('dashboard-nav')}`.trim()}>
                <span className="nav-icon" aria-hidden>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden>
                    <path d="M3 10.5L12 4l9 6.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1V10.5z" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </span>
                <span className="nav-text">Dashboard</span>
              </Nav.Link>
              <Nav.Link active={memberSection === 'my_loans'} onClick={() => setActiveSection('my_loans')} className={`tour-target-my-loans-nav ${memberSection === 'my_loans' ? 'active' : ''} ${getTourClass('my-loans-nav')}`.trim()}>
                <span className="nav-icon" aria-hidden>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden>
                    <rect x="3" y="7" width="18" height="13" rx="2" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/>
                    <path d="M16 3H8v4h8V3z" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </span>
                <span className="nav-text">My Loans</span>
              </Nav.Link>
              <Nav.Link active={memberSection === 'apply'} onClick={() => setActiveSection('apply')} className={memberSection === 'apply' ? 'active' : ''}>
                <span className="nav-icon" aria-hidden>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden>
                    <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </span>
                <span className="nav-text">Apply</span>
              </Nav.Link>
              <Nav.Link active={memberSection === 'payments'} onClick={() => setActiveSection('payments')} className={`tour-target-payments-nav ${memberSection === 'payments' ? 'active' : ''} ${getTourClass('payments-nav')}`.trim()}>
                <span className="nav-icon" aria-hidden>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden>
                    <rect x="2" y="5" width="20" height="14" rx="2" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/>
                    <path d="M2 10h20" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </span>
                <span className="nav-text">Payments</span>
              </Nav.Link>
              <Nav.Link
                active={memberSection === 'notifications'}
                onClick={() => setActiveSection('notifications')}
                className={`position-relative tour-target-notifications-nav ${memberSection === 'notifications' ? 'active' : ''} ${getTourClass('notifications-nav')}`.trim()}
              >
                <span className="nav-icon" aria-hidden>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden>
                    <path d="M15 17h5l-1.405-1.405A2.032 2.032 0 0 1 18 14.158V11c0-3.07-1.64-5.64-4.5-6.32V4a1.5 1.5 0 0 0-3 0v0.68C7.64 5.36 6 7.929 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h11z" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/>
                    <path d="M13.73 21a2 2 0 0 1-3.46 0" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </span>
                <span className="nav-text">Notifications</span>
                {unreadNotificationCount > 0 && (
                  <span
                    className="notification-dot"
                    aria-label={`${unreadNotificationCount} unread notifications`}
                    title={`${unreadNotificationCount} unread notifications`}
                  >
                    <span className="visually-hidden">{unreadNotificationCount} unread notifications</span>
                  </span>
                )}
              </Nav.Link>
              <Nav.Link active={memberSection === 'profile'} onClick={() => setActiveSection('profile')} className={`tour-target-profile-nav ${memberSection === 'profile' ? 'active' : ''} ${getTourClass('profile-nav')}`.trim()}>
                <span className="nav-icon" aria-hidden>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden>
                    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/>
                    <circle cx="12" cy="7" r="4" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </span>
                <span className="nav-text">Profile</span>
              </Nav.Link>
            </Nav>
            {memberSection === 'dashboard' && (
              <Nav className={`ms-auto align-items-center topbar-tour-button ${getTourClass('dashboard-nav')}`}>
                <Button
                  variant="outline-light"
                  size="sm"
                  className="tour-button me-2"
                  onClick={startWalkthrough}
                >
                  Take a tour
                </Button>
              </Nav>
            )}
            <Nav>
              <Nav.Link onClick={handleLogout}>Logout</Nav.Link>
            </Nav>
          </Navbar.Collapse>
        </Container>
      </Navbar>
      <Container fluid style={{ paddingLeft: '0', paddingRight: '0', paddingTop: '30px', paddingBottom: '30px', width: '100%' }}>
        <div className="section-content">
          {renderSectionContent()}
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
                  <Row className="g-4 mt-2">
                    <Col md={12}>
                      <div className="loan-detail-item">
                        <div className="detail-label">Next Payment Deadline</div>
                        <div className="detail-value">
                          {(() => {
                            const nextDueSummary = getLoanNextDueSummary(selectedLoan);
                            if (!nextDueSummary) return 'No pending deadline';
                            const amountDue = parseFloat(nextDueSummary.amountDue || 0).toFixed(2);
                            const dueDate = new Date(nextDueSummary.dueDate).toLocaleDateString();
                            return `${dueDate} · ₱${amountDue}${String(nextDueSummary.status).toUpperCase() === 'OVERDUE' ? ' (Overdue)' : ''}`;
                          })()}
                        </div>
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
          <Button variant="secondary" onClick={() => setShowLoanModal(false)}>
            Close
          </Button>
        </Modal.Footer>
      </Modal>
      <div className="mobile-bottom-nav d-lg-none">
        <button type="button" className="mb-nav-link" onClick={() => setActiveSection('dashboard')} aria-label="Dashboard">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden>
            <path d="M3 10.5L12 4l9 6.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1V10.5z" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </button>
        <button type="button" className="mb-nav-link" onClick={() => setActiveSection('my_loans')} aria-label="My Loans">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden>
            <rect x="3" y="7" width="18" height="13" rx="2" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M16 3H8v4h8V3z" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </button>
        <button type="button" className="mb-nav-link" onClick={() => setActiveSection('apply')} aria-label="Apply">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden>
            <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </button>
        <button type="button" className="mb-nav-link" onClick={() => setActiveSection('payments')} aria-label="Payments">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden>
            <rect x="2" y="5" width="20" height="14" rx="2" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M2 10h20" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </button>
        <button type="button" className="mb-nav-link position-relative" onClick={() => setActiveSection('notifications')} aria-label="Notifications">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden>
            <path d="M15 17h5l-1.405-1.405A2.032 2.032 0 0 1 18 14.158V11c0-3.07-1.64-5.64-4.5-6.32V4a1.5 1.5 0 0 0-3 0v0.68C7.64 5.36 6 7.929 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h11z" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M13.73 21a2 2 0 0 1-3.46 0" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
          {unreadNotificationCount > 0 && <span className="mb-badge badge bg-danger">{unreadNotificationCount > 9 ? '9+' : unreadNotificationCount}</span>}
        </button>
        <button type="button" className="mb-nav-link" onClick={() => setActiveSection('profile')} aria-label="Profile">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden>
            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/>
            <circle cx="12" cy="7" r="4" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </button>
      </div>
    </div>
  );
};

export default MemberDashboard;
