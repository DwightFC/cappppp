import React, { useEffect, useMemo, useState } from 'react';
import '../styles/MobileBottomNav.css';
import axios from 'axios';
import { Container, Row, Col, Card, Button, ListGroup, Form, Alert, Nav, InputGroup, Modal, Navbar, OverlayTrigger, Tooltip } from 'react-bootstrap';

const MEMBER_SECTIONS = [
  { key: 'dashboard', label: 'Dashboard', tourTarget: 'dashboard-nav', icon: 'home' },
  { key: 'my_loans', label: 'My Loans', tourTarget: 'my-loans-nav', icon: 'loans' },
  { key: 'apply', label: 'Apply', icon: 'apply' },
  { key: 'payments', label: 'Payments', tourTarget: 'payments-nav', icon: 'payments' },
  { key: 'notifications', label: 'Notifications', tourTarget: 'notifications-nav', icon: 'notifications' },
  { key: 'profile', label: 'Profile', tourTarget: 'profile-nav', icon: 'profile' },
];

const MEMBER_SECTION_LABELS = MEMBER_SECTIONS.reduce((labels, section) => {
  labels[section.key] = section.label;
  return labels;
}, {});

const PURPOSE_OPTIONS_BY_LOAN_TYPE = {
  PERSONAL: [
    'Education / Tuition',
    'Medical Expenses',
    'Home Repair',
    'Utility Bills',
    'Family Emergency',
    'Debt Consolidation',
    'Transportation',
    'Personal Purchase',
    'Other Personal Need',
  ],
  EMERGENCY: [
    'Medical Emergency',
    'Funeral / Burial Expense',
    'Urgent Utility Disconnection',
    'Calamity / Disaster Recovery',
    'Job Loss / Income Gap',
    'Emergency Travel',
    'Urgent Home Repair',
    'Other Emergency Need',
  ],
  BUSINESS: [
    'Working Capital',
    'Inventory Purchase',
    'Equipment / Tools',
    'Business Expansion',
    'Rent / Stall Payment',
    'Supplier Payment',
    'Marketing / Promotion',
    'Business Permit / Fees',
    'Other Business Need',
  ],
};

const OTHER_PURPOSES = new Set([
  'Other Personal Need',
  'Other Emergency Need',
  'Other Business Need',
]);
const MAX_OPEN_LOAN_COUNT = 2;
const MAX_ACTIVE_LOAN_PRINCIPAL = 20000;

const MemberNavIcon = ({ icon }) => {
  switch (icon) {
    case 'home':
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden>
          <path d="M3 10.5L12 4l9 6.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1V10.5z" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      );
    case 'loans':
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden>
          <rect x="3" y="7" width="18" height="13" rx="2" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/>
          <path d="M16 3H8v4h8V3z" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      );
    case 'apply':
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden>
          <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      );
    case 'payments':
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden>
          <rect x="2" y="5" width="20" height="14" rx="2" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/>
          <path d="M2 10h20" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      );
    case 'notifications':
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden>
          <path d="M15 17h5l-1.405-1.405A2.032 2.032 0 0 1 18 14.158V11c0-3.07-1.64-5.64-4.5-6.32V4a1.5 1.5 0 0 0-3 0v0.68C7.64 5.36 6 7.929 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h11z" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/>
          <path d="M13.73 21a2 2 0 0 1-3.46 0" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      );
    case 'profile':
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden>
          <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/>
          <circle cx="12" cy="7" r="4" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      );
    default:
      return null;
  }
};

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
  const memberSection = MEMBER_SECTION_LABELS[activeSection] ? activeSection : 'dashboard';
  const [notificationFilter, setNotificationFilter] = useState('all');
  const [notificationActionId, setNotificationActionId] = useState(null);
  const [notificationMessage, setNotificationMessage] = useState('');
  const [paymentHistory, setPaymentHistory] = useState([]);
  const [paymentHistoryLoading, setPaymentHistoryLoading] = useState(false);
  const [paymentHistoryError, setPaymentHistoryError] = useState('');
  const [paymentHistoryFilter, setPaymentHistoryFilter] = useState('all');
  const [paymentFocusIndex, setPaymentFocusIndex] = useState(0);
  const [loanFilter, setLoanFilter] = useState('all');
  const [paymentSchedules, setPaymentSchedules] = useState([]);
  const [paymentSchedulesLoading, setPaymentSchedulesLoading] = useState(false);
  const [paymentSchedulesError, setPaymentSchedulesError] = useState('');
  const [showGCashModal, setShowGCashModal] = useState(false);
  const [copyLinkStatus, setCopyLinkStatus] = useState('');
  const [showWalkthrough, setShowWalkthrough] = useState(false);
  const [walkthroughStep, setWalkthroughStep] = useState(0);
  const [otherPurpose, setOtherPurpose] = useState('');
  const [supportingDocuments, setSupportingDocuments] = useState([]);
  const gcashPaymentLink = 'https://gcash.example.com/pay?invoice=UPCOMING-LOAN';
  const unreadNotificationCount = notifications.filter((notification) => !notification.is_read).length;
  const totalLoans = loans.length;
  const outstanding = loans.reduce((sum, loan) => sum + parseFloat(loan.principal || 0), 0);
  const pendingApps = applications.filter(app => app.status === 'PENDING');
  const recentLoans = loans.slice(0, 3);
  const interestRate = 1;
  const currentPurposeOptions = PURPOSE_OPTIONS_BY_LOAN_TYPE[loanType] || PURPOSE_OPTIONS_BY_LOAN_TYPE.PERSONAL;
  const isOtherPurpose = OTHER_PURPOSES.has(purpose);
  const otherPurposeText = otherPurpose.trim();
  const finalPurpose = isOtherPurpose ? (otherPurposeText ? `${purpose}: ${otherPurposeText}` : '') : purpose;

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
      setActiveSection('dashboard');
      setShowWalkthrough(true);
      setWalkthroughStep(0);
    }
  }, [setActiveSection]);

  useEffect(() => {
    if (purpose && !currentPurposeOptions.includes(purpose)) {
      setPurpose('');
      setOtherPurpose('');
    }
  }, [currentPurposeOptions, purpose, setPurpose]);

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
  const currentWalkthroughStep = walkthroughSteps[walkthroughStep] || walkthroughSteps[0];
  const getTourClass = (target) => (activeTourTarget === target ? 'tour-highlight active' : '');

  useEffect(() => {
    if (!showWalkthrough) return;
    const step = walkthroughSteps[walkthroughStep];
    if (!step) return;

    const scrollToTarget = () => {
      const matchingTargets = Array.from(document.querySelectorAll(`.tour-target-${step.target}`));
      const element = matchingTargets.find((target) => target.getClientRects().length > 0);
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
      if (normalizedRating === 'HIGH' || normalizedRating === 'HIGH RISK' || normalizedRating === 'POOR') return 'HIGH';
      if (normalizedRating === 'EXCELLENT' || normalizedRating === 'GOOD') return 'LOW';
      if (normalizedRating === 'FAIR') return 'MEDIUM';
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

  const getDisplayScheduleAmount = (schedule) => {
    const loan = schedule?.loan;
    if (!loan || loan.application?.interest_type !== 'diminishing') {
      return parseFloat(schedule?.amount_due || 0) || 0;
    }

    const schedulesForLoan = paymentSchedules
      .filter((item) => Number(item.loan?.id) === Number(loan.id))
      .sort((a, b) => new Date(a.due_date) - new Date(b.due_date) || Number(a.id || 0) - Number(b.id || 0));
    const installmentIndex = Math.max(0, schedulesForLoan.findIndex((item) => Number(item.id) === Number(schedule.id)));
    const duration = Math.max(1, schedulesForLoan.length || 12);
    const principal = parseFloat(loan.principal || 0) || 0;
    const monthlyRate = (parseFloat(loan.interest_rate || 0) || 0) / 100;
    const monthlyPrincipal = principal / duration;
    const remainingPrincipal = Math.max(0, principal - (monthlyPrincipal * installmentIndex));

    return monthlyPrincipal + (remainingPrincipal * monthlyRate);
  };

  const isScheduleCoveredByPaidProgress = (schedule) => {
    const loan = schedule?.loan;
    if (!loan) return false;

    const { paid } = calculateLoanProgress(loan);
    const schedulesForLoan = paymentSchedules
      .filter((item) => Number(item.loan?.id) === Number(loan.id))
      .sort((a, b) => new Date(a.due_date) - new Date(b.due_date) || Number(a.id || 0) - Number(b.id || 0));
    const scheduleIndex = schedulesForLoan.findIndex((item) => Number(item.id) === Number(schedule.id));
    if (scheduleIndex < 0) return false;

    const paidRequiredThroughSchedule = schedulesForLoan
      .slice(0, scheduleIndex + 1)
      .reduce((sum, item) => sum + getDisplayScheduleAmount(item), 0);

    return paid + 0.01 >= paidRequiredThroughSchedule;
  };

  const getUpcomingPaymentSummary = () => {
    const upcomingSchedules = [...paymentSchedules]
      .filter((schedule) => ['PENDING', 'OVERDUE'].includes(String(schedule.status).toUpperCase()) && parseFloat(schedule.amount_due || 0) > 0 && !isScheduleCoveredByPaidProgress(schedule))
      .sort((a, b) => new Date(a.due_date) - new Date(b.due_date));

    return {
      upcomingSchedules,
      nextSchedule: upcomingSchedules[0],
      pendingCount: upcomingSchedules.filter((schedule) => String(schedule.status).toUpperCase() === 'PENDING').length,
      overdueCount: upcomingSchedules.filter((schedule) => String(schedule.status).toUpperCase() === 'OVERDUE').length,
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

  const formatCurrency = (value) => `PHP ${parseFloat(value || 0).toFixed(2)}`;

  const getActiveLoanEligibility = () => {
    const activeLoans = loans.filter((loan) => String(loan.status || '').toUpperCase() === 'ACTIVE');
    const pendingApplications = applications.filter((app) => String(app.status || '').toUpperCase() === 'PENDING');
    const openLoanCount = activeLoans.length + pendingApplications.length;
    const activePrincipal = activeLoans.reduce((sum, loan) => sum + parseFloat(loan.principal || 0), 0);
    const hasUnpaidLoans = loans.some((loan) => parseFloat(loan.remaining_balance || 0) > 0);
    const numericScore = Number(profile.credit_score);
    const rating = String(profile.credit_rating || '').trim().toLowerCase();
    const isHighRisk = (Number.isFinite(numericScore) && numericScore < 400) || ['poor', 'high risk', 'high'].includes(rating);
    const remainingCapacity = Math.max(0, MAX_ACTIVE_LOAN_PRINCIPAL - activePrincipal);
    const blockingReasons = [];

    if (isHighRisk && hasUnpaidLoans) {
      blockingReasons.push('Your account is currently high risk while you have unpaid loans. Please pay off all outstanding loans before applying again.');
    }

    if (openLoanCount >= MAX_OPEN_LOAN_COUNT) {
      blockingReasons.push(`You already have ${openLoanCount} pending and active loans combined. Members can have at most ${MAX_OPEN_LOAN_COUNT} open loans at a time.`);
    }

    if (remainingCapacity <= 0) {
      blockingReasons.push(`Your active loan principal is already ${formatCurrency(activePrincipal)}. The active principal limit is ${formatCurrency(MAX_ACTIVE_LOAN_PRINCIPAL)}.`);
    } else if (remainingCapacity < 1000) {
      blockingReasons.push(`Your remaining active-loan capacity is ${formatCurrency(remainingCapacity)}, which is below the minimum loan amount of ${formatCurrency(1000)}.`);
    }

    return {
      activeLoans,
      pendingApplications,
      openLoanCount,
      activePrincipal,
      remainingCapacity,
      canApply: blockingReasons.length === 0,
      blockingReasons,
    };
  };

  const formatApiError = (data) => {
    if (!data) return 'Failed to submit application.';
    if (typeof data === 'string') return data;
    if (Array.isArray(data)) return data.map(formatApiError).join(' ');
    if (typeof data === 'object') {
      if (data.detail) return formatApiError(data.detail);
      return Object.entries(data)
        .map(([field, value]) => `${field.replace(/_/g, ' ')}: ${formatApiError(value)}`)
        .join(' ');
    }
    return String(data);
  };

  const formatDate = (value, options = {}) => {
    if (!value) return 'N/A';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return 'N/A';
    return date.toLocaleDateString(undefined, options);
  };

  const getDaysUntilDue = (dueDate) => {
    if (!dueDate) return null;
    const today = new Date();
    const due = new Date(dueDate);
    if (Number.isNaN(due.getTime())) return null;
    today.setHours(0, 0, 0, 0);
    due.setHours(0, 0, 0, 0);
    return Math.ceil((due - today) / (1000 * 60 * 60 * 24));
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

  const getNotificationMeta = (type) => {
    switch (type) {
      case 'LOAN_APPROVED':
        return { label: 'Loan Approved', className: 'notification-type-approved' };
      case 'PAYMENT_RECORDED':
        return { label: 'Payment Recorded', className: 'notification-type-payment' };
      case 'PAYMENT_REMINDER':
        return { label: 'Payment Reminder', className: 'notification-type-reminder' };
      case 'LOAN_OVERDUE':
        return { label: 'Loan Overdue', className: 'notification-type-overdue' };
      default:
        return { label: String(type || 'Notification').replace(/_/g, ' '), className: 'notification-type-default' };
    }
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
    const eligibility = getActiveLoanEligibility();
    if (!eligibility.canApply) {
      setMessage(eligibility.blockingReasons.join(' '));
      return;
    }
    const amountNum = parseFloat(amount);
    if (Number.isNaN(amountNum) || amountNum <= 0) {
      setMessage('Please enter a valid amount greater than zero.');
      return;
    }
    if (amountNum > eligibility.remainingCapacity) {
      setMessage(`Your remaining active-loan capacity is ${formatCurrency(eligibility.remainingCapacity)}. Enter a lower amount or pay down an active loan first.`);
      return;
    }
    if (amountNum < 1000 || amountNum > 20000) {
      setMessage('Loan amount must be between ₱1,000 and ₱20,000.');
      return;
    }
    setMessage('');
    if (!finalPurpose) {
      setMessage('Please select a loan purpose. If you choose Other, add a short description.');
      return;
    }
    setShowConfirmModal(true);
  };

  const confirmApplyForLoan = async () => {
    const amountNum = parseFloat(amount);
    try {
      const formData = new FormData();
      formData.append('amount_requested', amountNum);
      formData.append('loan_type', loanType);
      formData.append('interest_type', interestType);
      formData.append('purpose', finalPurpose);
      supportingDocuments.forEach((file) => {
        formData.append('supporting_documents', file);
      });

      await axios.post('http://localhost:8000/api/loans/applications/create/', formData, {
        auth: { username, password },
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setShowConfirmModal(false);
      setMessage('Loan application submitted successfully!');
      setAmount('');
      setPurpose('');
      setOtherPurpose('');
      setSupportingDocuments([]);
      setDurationMonths('12');
      const appsRes = await axios.get('http://localhost:8000/api/loans/applications/', { auth: { username, password } });
      const payments = {};
      appsRes.data.forEach((app) => {
        if (app.amount_paid) payments[app.id] = parseFloat(app.amount_paid);
      });
      setApplicationPayments(payments);
    } catch (err) {
      const errorMsg = formatApiError(err.response?.data);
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

    const isChangingSensitive = Boolean(newPassword);
    if (isChangingSensitive && !currentPassword) {
      setProfileMessage('Current password is required when changing your password.');
      return;
    }

    const payload = {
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

  useEffect(() => {
    const upcomingCount = paymentSchedules.filter((schedule) => ['PENDING', 'OVERDUE'].includes(String(schedule.status).toUpperCase()) && parseFloat(schedule.amount_due || 0) > 0).length;
    if (paymentFocusIndex >= upcomingCount) {
      setPaymentFocusIndex(Math.max(upcomingCount - 1, 0));
    }
  }, [paymentSchedules, paymentFocusIndex]);

  const refreshNotifications = async () => {
    const res = await axios.get('http://localhost:8000/api/notifications/', { auth: { username, password } });
    setNotifications(res.data);
  };

  const markNotificationAsRead = async (notificationId) => {
    setNotificationMessage('');
    setNotificationActionId(notificationId);
    try {
      await axios.post(`http://localhost:8000/api/notifications/${notificationId}/read/`, {}, { auth: { username, password } });
      await refreshNotifications();
      setNotificationMessage('Notification marked as read.');
    } catch (err) {
      setNotificationMessage('Unable to update that notification. Please try again.');
    } finally {
      setNotificationActionId(null);
    }
  };

  const markAllNotificationsAsRead = async () => {
    setNotificationMessage('');
    setNotificationActionId('all');
    try {
      await axios.post('http://localhost:8000/api/notifications/mark-all-read/', {}, { auth: { username, password } });
      await refreshNotifications();
      setNotificationMessage('All notifications marked as read.');
    } catch (err) {
      setNotificationMessage('Unable to mark notifications as read. Please try again.');
    } finally {
      setNotificationActionId(null);
    }
  };

  const renderProfileSection = () => {
    const score = profile.credit_score != null ? profile.credit_score : 'N/A';
    const rating = profile.credit_rating || 'N/A';
    const riskLabel = getRiskLabel(profile.credit_score, profile.credit_rating);
    const scoreColor = profile.credit_score == null ? '#6c757d' : profile.credit_score >= 600 ? '#28a745' : profile.credit_score >= 400 ? '#ffc107' : '#dc3545';
    const memberSince = profile.created_at ? new Date(profile.created_at).toLocaleDateString() : 'N/A';
    const displayName = [profile.first_name, profile.last_name].filter(Boolean).join(' ') || profile.full_name || profile.name || profile.username || username || 'Member';
    const verificationStatus = profile.verification_status || 'Unknown';
    const scoreTier = profile.credit_score == null
      ? 'not-scored'
      : profile.credit_score >= 600
        ? 'low'
        : profile.credit_score >= 400
          ? 'medium'
          : 'high';
    const profileDetails = [
      { label: 'Username', value: profile.username || username || 'N/A' },
      { label: 'Email', value: profile.email || 'N/A' },
      { label: 'Member Since', value: memberSince },
      { label: 'Verification', value: verificationStatus },
    ];

    return (
      <Row className="g-4 profile-layout">
        <Col lg={7}>
          <Card className="shadow-sm profile-card">
            <Card.Header className="profile-card-header">
              <div>
                <div className="profile-eyebrow">Account Profile</div>
                <h3>Personal Information</h3>
              </div>
              <span className="profile-lock-pill">Protected</span>
            </Card.Header>
            <Card.Body>
              {profileMessage && <Alert variant={profileMessage.includes('success') ? 'success' : 'danger'}>{profileMessage}</Alert>}
              <div className="profile-identity-panel">
                <div className="profile-avatar" aria-hidden="true">
                  {(displayName || 'M').charAt(0).toUpperCase()}
                </div>
                <div>
                  <h4>{displayName}</h4>
                  <p>Core identity details are managed by LoanMoto to keep your account records consistent.</p>
                </div>
              </div>

              <div className="profile-detail-grid">
                {profileDetails.map((detail) => (
                  <div className="profile-detail-item" key={detail.label}>
                    <span>{detail.label}</span>
                    <strong>{detail.value}</strong>
                  </div>
                ))}
              </div>

              <Form onSubmit={saveProfile}>
                <div className="profile-form-section">
                  <div>
                    <h4>Contact & Security</h4>
                    <p>Update reachable contact details or change your password.</p>
                  </div>
                </div>
                <Form.Group className="mb-3 profile-field">
                  <Form.Label>Phone Number</Form.Label>
                  <Form.Control type="text" value={profile.phone_number || ''} onChange={(e) => setProfile({ ...profile, phone_number: e.target.value })} />
                </Form.Group>
                {newPassword && (
                  <Form.Group className="mb-3 profile-field">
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
                <Form.Group className="mb-3 profile-field">
                  <Form.Label>New Password</Form.Label>
                  <InputGroup>
                    <Form.Control type={showPassword ? 'text' : 'password'} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="Leave blank to keep current password" autoComplete="off" />
                    <Button variant="outline-secondary" onClick={() => setShowPassword((prev) => !prev)}>
                      {showPassword ? 'Hide' : 'Show'}
                    </Button>
                  </InputGroup>
                </Form.Group>
                <Form.Group className="mb-3 profile-field">
                  <Form.Label>Confirm New Password</Form.Label>
                  <InputGroup>
                    <Form.Control type={showPassword ? 'text' : 'password'} value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder="Repeat new password" autoComplete="off" />
                    <Button variant="outline-secondary" onClick={() => setShowPassword((prev) => !prev)}>
                      {showPassword ? 'Hide' : 'Show'}
                    </Button>
                  </InputGroup>
                </Form.Group>
                <Button type="submit" className="profile-save-btn">Save Changes</Button>
              </Form>
            </Card.Body>
          </Card>
        </Col>

        <Col lg={5}>
          <Card className="shadow-sm h-100 credit-profile-card">
            <Card.Header className="profile-card-header">
              <div>
                <div className="profile-eyebrow">Borrower Standing</div>
                <h3>Credit Score</h3>
              </div>
            </Card.Header>
            <Card.Body>
              <div className="credit-score-hero">
                <div>
                  <div className="text-muted">Current Borrower Score</div>
                  <h2 style={{ color: scoreColor }}>{score}</h2>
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
              <div className="credit-tier-grid">
                <div className={`credit-tier-card low ${scoreTier === 'low' ? 'active' : ''}`}>
                  <strong>600+</strong> Low risk
                </div>
                <div className={`credit-tier-card medium ${scoreTier === 'medium' ? 'active' : ''}`}>
                  <strong>400-599</strong> Medium risk
                </div>
                <div className={`credit-tier-card high ${scoreTier === 'high' ? 'active' : ''}`}>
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
    const showCurrentSection = loanFilter === 'all' || loanFilter === 'ACTIVE';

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
            <Card.Body className="pb-0">
              <Alert variant="info" className="mb-0">
                Pending applications are not approved loans yet. They will move to active loans only after GM approval.
              </Alert>
            </Card.Body>
            <ListGroup variant="flush">
              {pendingApps.map((app) => (
                <ListGroup.Item key={app.id} className="loan-item" onClick={() => { setSelectedLoan(app); setShowLoanModal(true); }} style={{ cursor: 'pointer', transition: 'all 0.2s ease' }}>
                  App ID: {app.id} — Amount: ₱{app.amount_requested} — Type: {loanTypeLabels[app.loan_type] || 'Unknown'} — Purpose: {app.purpose || 'N/A'}
                </ListGroup.Item>
              ))}
            </ListGroup>
          </Card>
        )}

        {loanFilter === 'PENDING' && pendingApps.length === 0 && (
          <Card className="mb-4 shadow-sm">
            <ListGroup variant="flush">
              <ListGroup.Item>No pending applications right now.</ListGroup.Item>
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
    const eligibility = getActiveLoanEligibility();
    const {
      principal,
      duration,
      interestAmount,
      totalPayment,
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
            <Alert variant={eligibility.canApply ? 'info' : 'warning'} className="loan-eligibility-alert">
              <div className="fw-semibold">Application eligibility</div>
              <div>
                Open loans: {eligibility.openLoanCount}/{MAX_OPEN_LOAN_COUNT} ({eligibility.activeLoans.length} active, {eligibility.pendingApplications.length} pending) | Active principal: {formatCurrency(eligibility.activePrincipal)} | Available: {formatCurrency(eligibility.remainingCapacity)}
              </div>
              {!eligibility.canApply && (
                <ul className="mb-0 mt-2">
                  {eligibility.blockingReasons.map((reason) => (
                    <li key={reason}>{reason}</li>
                  ))}
                </ul>
              )}
            </Alert>
            <Form onSubmit={openConfirmModal}>
              <Form.Group className="mb-3">
                <Form.Label>Amount Requested</Form.Label>
                <Form.Control type="number" min="1000" max="20000" step="0.01" placeholder="Enter between ₱1,000 and ₱20,000" value={amount} onChange={(e) => setAmount(e.target.value)} required />
                <Form.Text className="text-muted">Loan amount must be between <strong>₱1,000</strong> and <strong>₱20,000</strong>.</Form.Text>
              </Form.Group>
              <Form.Text className="text-muted d-block mb-3">Members can have up to <strong>2 pending and active loans combined</strong> at a time.</Form.Text>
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
                <Form.Select value={purpose} onChange={(e) => setPurpose(e.target.value)} required>
                  <option value="">Select a purpose</option>
                  {currentPurposeOptions.map((option) => (
                    <option key={option} value={option}>{option}</option>
                  ))}
                </Form.Select>
                <Form.Text className="text-muted">Purpose options are based on the selected loan type.</Form.Text>
              </Form.Group>
              {isOtherPurpose && (
                <Form.Group className="mb-3">
                  <Form.Label>Describe Other Purpose</Form.Label>
                  <Form.Control
                    as="textarea"
                    rows={2}
                    value={otherPurpose}
                    onChange={(e) => setOtherPurpose(e.target.value)}
                    placeholder="Briefly describe what this loan will be used for"
                    required
                  />
                </Form.Group>
              )}
              <Form.Group className="mb-3">
                <Form.Label>Supporting Documents</Form.Label>
                <Form.Control
                  type="file"
                  multiple
                  accept="image/*,.pdf,.doc,.docx"
                  onChange={(e) => setSupportingDocuments(Array.from(e.target.files || []))}
                />
                <Form.Text className="text-muted">Optional. Attach receipts, quotations, school bills, medical documents, permits, or other proof for faster review.</Form.Text>
                {supportingDocuments.length > 0 && (
                  <div className="small text-muted mt-2">
                    {supportingDocuments.length} file{supportingDocuments.length === 1 ? '' : 's'} selected
                  </div>
                )}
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
                      <div className="text-muted">Starting payment</div>
                      <div><strong>₱{firstPayment.toFixed(2)}</strong></div>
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
              <Button variant="primary" type="submit" disabled={!eligibility.canApply} style={{ backgroundColor: '#9A56BC', borderColor: '#9A56BC' }}>Submit</Button>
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
              <ListGroup.Item><strong>Starting payment:</strong> ₱{firstPayment.toFixed(2)}</ListGroup.Item>
              {interestType === 'diminishing' && (
                <>
                  <ListGroup.Item><strong>First payment:</strong> ₱{firstPayment.toFixed(2)}</ListGroup.Item>
                  <ListGroup.Item><strong>Final payment:</strong> ₱{lastPayment.toFixed(2)}</ListGroup.Item>
                </>
              )}
              <ListGroup.Item><strong>Interest / payment:</strong> ₱{interestPerInstallment.toFixed(2)}</ListGroup.Item>
              <ListGroup.Item><strong>Purpose:</strong> {finalPurpose || 'N/A'}</ListGroup.Item>
              <ListGroup.Item><strong>Supporting Documents:</strong> {supportingDocuments.length} file{supportingDocuments.length === 1 ? '' : 's'}</ListGroup.Item>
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

  const renderNotificationsSection = () => {
    const unreadCount = notifications.filter((notification) => !notification.is_read).length;
    const filteredNotifications = notifications.filter((notification) => {
      if (notificationFilter === 'unread') return !notification.is_read;
      if (notificationFilter === 'read') return notification.is_read;
      return true;
    });

    return (
      <Card className="shadow-sm notification-center-card">
        <Card.Header className="notification-center-header">
          <div>
            <div className="d-flex align-items-center gap-2 flex-wrap">
              <span>Notifications</span>
              <span className="badge bg-primary">{unreadCount} unread</span>
              <span className="badge bg-secondary">{notifications.length} total</span>
            </div>
            <div className="text-muted small mt-1">Track account updates, approvals, reminders, and payment notices here.</div>
          </div>
          <Button
            size="sm"
            variant="outline-primary"
            className="notification-read-all-btn"
            onClick={markAllNotificationsAsRead}
            disabled={unreadCount === 0 || notificationActionId === 'all'}
          >
            {notificationActionId === 'all' ? 'Updating...' : 'Mark all as read'}
          </Button>
        </Card.Header>
        <Card.Body>
          {notificationMessage && (
            <Alert
              variant={notificationMessage.toLowerCase().includes('unable') ? 'warning' : 'success'}
              className="mb-3"
              onClose={() => setNotificationMessage('')}
              dismissible
            >
              {notificationMessage}
            </Alert>
          )}

          <div className="notification-filter-bar">
            {[
              ['all', 'All', notifications.length],
              ['unread', 'Unread', unreadCount],
              ['read', 'Read', notifications.length - unreadCount],
            ].map(([value, label, count]) => (
              <button
                key={value}
                type="button"
                className={`notification-filter-pill ${notificationFilter === value ? 'active' : ''}`}
                onClick={() => setNotificationFilter(value)}
              >
                {label}
                <span>{count}</span>
              </button>
            ))}
          </div>

          {notifications.length === 0 ? (
            <div className="notification-empty-state">
              <h5>No notifications yet</h5>
              <p className="mb-0">Approvals, payment reminders, and account updates will appear here.</p>
            </div>
          ) : filteredNotifications.length === 0 ? (
            <div className="notification-empty-state">
              <h5>No {notificationFilter} notifications</h5>
              <p className="mb-0">Try another filter to see more updates.</p>
            </div>
          ) : (
            <div className="notification-list">
              {filteredNotifications.map((notification) => {
                const meta = getNotificationMeta(notification.type);
                return (
                  <div
                    key={notification.id}
                    className={`notification-item-card ${notification.is_read ? 'notification-read' : 'notification-unread'} ${meta.className}`}
                  >
                    <div className="notification-item-card__marker" aria-hidden="true" />
                    <div className="notification-item-card__body">
                      <div className="notification-item-card__top">
                        <div className="d-flex align-items-center gap-2 flex-wrap">
                          <span className="notification-type-label">{meta.label}</span>
                          <span className={`badge rounded-pill ${notification.is_read ? 'bg-light text-dark' : 'bg-primary'}`}>
                            {notification.is_read ? 'Read' : 'Unread'}
                          </span>
                        </div>
                        <small className="text-muted">{new Date(notification.created_at).toLocaleString()}</small>
                      </div>
                      <div className="notification-message">{notification.message}</div>
                      {!notification.is_read && (
                        <Button
                          size="sm"
                          variant="outline-secondary"
                          className="mt-3"
                          onClick={() => markNotificationAsRead(notification.id)}
                          disabled={notificationActionId === notification.id}
                        >
                          {notificationActionId === notification.id ? 'Saving...' : 'Mark read'}
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card.Body>
      </Card>
    );
  };

  const renderPaymentsSection = () => {
    const { upcomingSchedules, pendingCount, overdueCount } = getUpcomingPaymentSummary();
    const focusedSchedule = upcomingSchedules[paymentFocusIndex] || upcomingSchedules[0];
    const filteredPayments = paymentHistory.filter((payment) => {
      if (paymentHistoryFilter === 'late') return payment.is_late;
      if (paymentHistoryFilter === 'on-time') return !payment.is_late;
      return true;
    });
    const totalPaid = paymentHistory.reduce((sum, payment) => sum + parseFloat(payment.amount_paid || 0), 0);
    const totalDue = upcomingSchedules.reduce((sum, schedule) => sum + getDisplayScheduleAmount(schedule), 0);
    const activePaymentLoans = loans
      .filter((loan) => String(loan.status || '').toUpperCase() === 'ACTIVE' || parseFloat(loan.remaining_balance || 0) > 0)
      .sort((a, b) => {
        const aDue = getLoanNextDueSummary(a)?.dueDate;
        const bDue = getLoanNextDueSummary(b)?.dueDate;
        if (!aDue && !bDue) return 0;
        if (!aDue) return 1;
        if (!bDue) return -1;
        return new Date(aDue) - new Date(bDue);
      });
    const selectedPaymentLoan = focusedSchedule?.loan || activePaymentLoans[0];
    const selectedLoanProgress = selectedPaymentLoan ? calculateLoanProgress(selectedPaymentLoan) : { totalPayable: 0, remainingBalance: 0, paid: 0, percentPaid: 0 };
    const selectedLoanNextDue = selectedPaymentLoan ? getLoanNextDueSummary(selectedPaymentLoan) : null;
    const totalOutstanding = activePaymentLoans.reduce((sum, loan) => sum + calculateLoanProgress(loan).remainingBalance, 0);
    const daysUntilDue = getDaysUntilDue(focusedSchedule?.due_date);
    const dueLabel = daysUntilDue == null
      ? 'No due date'
      : daysUntilDue < 0
        ? `${Math.abs(daysUntilDue)} day${Math.abs(daysUntilDue) === 1 ? '' : 's'} overdue`
        : daysUntilDue === 0
          ? 'Due today'
          : `Due in ${daysUntilDue} day${daysUntilDue === 1 ? '' : 's'}`;
    const canGoPreviousPayment = paymentFocusIndex > 0;
    const canGoNextPayment = paymentFocusIndex < upcomingSchedules.length - 1;

    return (
      <div className="payment-center">
        <Card className={`shadow-sm payment-priority-card ${String(focusedSchedule?.status || '').toUpperCase() === 'OVERDUE' ? 'is-overdue' : ''}`}>
          <Card.Body>
            <div className="payment-priority-header">
              <div>
                <div className="member-home-eyebrow">Loan Statement</div>
                <h2>{selectedPaymentLoan ? 'Your Loan Payment Snapshot' : 'No Active Loan Balance'}</h2>
                <p>{selectedPaymentLoan ? 'Review your current loan balance, next due date, and payment progress in one place.' : 'Your active loan balance is clear right now.'}</p>
              </div>
              <div className="payment-status-stack">
                <span className={`payment-status-pill ${String(focusedSchedule?.status || '').toLowerCase() || 'clear'}`}>
                  {focusedSchedule ? focusedSchedule.status : 'Clear'}
                </span>
                <span>{dueLabel}</span>
              </div>
            </div>

            {paymentSchedulesLoading ? (
              <div className="payment-empty-state">Loading upcoming payment details...</div>
            ) : paymentSchedulesError ? (
              <Alert variant="warning" className="mb-0">{paymentSchedulesError}</Alert>
            ) : selectedPaymentLoan ? (
              <>
                <div className="payment-loan-statement">
                  <div className="payment-loan-statement-main">
                    <div>
                      <span>Loan Reference</span>
                      <strong>Loan #{selectedPaymentLoan.id || focusedSchedule?.loan?.id || 'N/A'}</strong>
                    </div>
                    <div>
                      <span>Loan Type</span>
                      <strong>{loanTypeLabels[selectedPaymentLoan.application?.loan_type] || selectedPaymentLoan.application?.loan_type || 'Loan'}</strong>
                    </div>
                  </div>

                  <div className="payment-loan-balance-grid">
                    <div>
                      <span>Total Payable</span>
                      <strong>{formatCurrency(selectedLoanProgress.totalPayable)}</strong>
                    </div>
                    <div>
                      <span>Paid So Far</span>
                      <strong>{formatCurrency(selectedLoanProgress.paid)}</strong>
                    </div>
                    <div>
                      <span>Remaining Balance</span>
                      <strong>{formatCurrency(selectedLoanProgress.remainingBalance)}</strong>
                    </div>
                    <div>
                      <span>Next Due</span>
                      <strong>{selectedLoanNextDue?.dueDate ? formatDate(selectedLoanNextDue.dueDate, { month: 'short', day: 'numeric', year: 'numeric' }) : 'No due date'}</strong>
                    </div>
                  </div>

                  <div className="payment-loan-progress">
                    <div>
                      <span>Loan payoff progress</span>
                      <strong>{selectedLoanProgress.percentPaid}% paid</strong>
                    </div>
                    <div className="payment-progress-bar">
                      <div className="payment-progress-fill" style={{ width: `${selectedLoanProgress.percentPaid}%` }} />
                    </div>
                  </div>
                </div>

                <div className="payment-priority-grid">
                  <div>
                    <span>Amount Due</span>
                    <strong>{focusedSchedule ? formatCurrency(getDisplayScheduleAmount(focusedSchedule)) : 'No unpaid schedule'}</strong>
                  </div>
                  <div>
                    <span>Due Date</span>
                    <strong>{focusedSchedule?.due_date ? formatDate(focusedSchedule.due_date, { month: 'short', day: 'numeric', year: 'numeric' }) : 'No due date'}</strong>
                  </div>
                  <div>
                    <span>Loan Reference</span>
                    <strong>Loan #{selectedPaymentLoan.id || 'N/A'}</strong>
                  </div>
                  <div>
                    <span>Schedule</span>
                    <strong>{focusedSchedule ? `${paymentFocusIndex + 1} of ${upcomingSchedules.length}` : 'No schedule'}</strong>
                  </div>
                </div>

                <div className="payment-action-row">
                  <Button variant="primary" onClick={() => setShowGCashModal(true)} disabled={!focusedSchedule}>
                    Pay with GCash
                  </Button>
                  {upcomingSchedules.length > 0 && (
                    <div className="payment-stepper" aria-label="Payment schedule navigation">
                    <Button
                      variant="outline-secondary"
                      size="sm"
                      onClick={() => setPaymentFocusIndex((index) => Math.max(index - 1, 0))}
                      disabled={!canGoPreviousPayment}
                    >
                      Previous
                    </Button>
                    <span>{paymentFocusIndex + 1} / {upcomingSchedules.length}</span>
                    <Button
                      variant="outline-secondary"
                      size="sm"
                      onClick={() => setPaymentFocusIndex((index) => Math.min(index + 1, upcomingSchedules.length - 1))}
                      disabled={!canGoNextPayment}
                    >
                      Next
                    </Button>
                    </div>
                  )}
                  <span>{pendingCount} pending schedule{pendingCount === 1 ? '' : 's'}{overdueCount > 0 ? `, ${overdueCount} overdue` : ''}</span>
                </div>
              </>
            ) : (
              <div className="payment-empty-state">
                <h5>No upcoming payments</h5>
                <p>Once a loan has an active payment schedule, the next due date will appear here.</p>
              </div>
            )}
          </Card.Body>
        </Card>

        <div className="payment-summary-grid">
          <div className="payment-summary-tile">
            <span>Total Paid</span>
            <strong>{formatCurrency(totalPaid)}</strong>
          </div>
          <div className="payment-summary-tile">
            <span>Upcoming Due</span>
            <strong>{formatCurrency(totalDue)}</strong>
          </div>
          <div className="payment-summary-tile">
            <span>Outstanding Balance</span>
            <strong>{formatCurrency(totalOutstanding)}</strong>
          </div>
          <div className="payment-summary-tile">
            <span>Payment Records</span>
            <strong>{paymentHistory.length}</strong>
          </div>
        </div>

        <Row className="g-4">
          <Col lg={5}>
            <Card className="shadow-sm payment-schedule-card h-100">
              <Card.Header className="payment-card-header">
                <div>
                  <div className="profile-eyebrow">Schedule Queue</div>
                  <h3>Upcoming Installments</h3>
                </div>
                <span className="badge bg-secondary">{upcomingSchedules.length}</span>
              </Card.Header>
              <Card.Body>
                {paymentSchedulesLoading ? (
                  <div className="payment-empty-state">Loading schedule...</div>
                ) : paymentSchedulesError ? (
                  <Alert variant="warning" className="mb-0">{paymentSchedulesError}</Alert>
                ) : upcomingSchedules.length === 0 ? (
                  <div className="payment-empty-state">
                    <h5>Nothing due</h5>
                    <p>No unpaid schedules are waiting right now.</p>
                  </div>
                ) : (
                  <div className="payment-schedule-list">
                    {upcomingSchedules.slice(0, 5).map((schedule, index) => {
                      const scheduleDays = getDaysUntilDue(schedule.due_date);
                      const scheduleStatus = String(schedule.status || '').toLowerCase();
                      return (
                        <button
                          type="button"
                          className={`payment-schedule-item ${scheduleStatus} ${index === paymentFocusIndex ? 'active' : ''}`.trim()}
                          key={schedule.id}
                          onClick={() => setPaymentFocusIndex(index)}
                        >
                          <div>
                            <strong>Loan #{schedule.loan?.id || 'N/A'}</strong>
                            <span>{formatDate(schedule.due_date, { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                          </div>
                          <div className="payment-schedule-amount">
                            <strong>{formatCurrency(getDisplayScheduleAmount(schedule))}</strong>
                            <span>{scheduleDays == null ? schedule.status : scheduleDays < 0 ? 'Overdue' : scheduleDays === 0 ? 'Today' : `${scheduleDays}d left`}</span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </Card.Body>
            </Card>
          </Col>

          <Col lg={7}>
            <Card className="shadow-sm payment-history-card h-100">
              <Card.Header className="payment-card-header">
                <div>
                  <div className="profile-eyebrow">Ledger</div>
                  <h3>Payment History</h3>
                  <p>Review recorded payments and loan balances.</p>
                </div>
                <Form.Select className="payment-history-filter" value={paymentHistoryFilter} onChange={(e) => setPaymentHistoryFilter(e.target.value)}>
                  <option value="all">All payments</option>
                  <option value="late">Late only</option>
                  <option value="on-time">On-time only</option>
                </Form.Select>
              </Card.Header>
              <Card.Body>
                {paymentHistoryLoading ? (
                  <div className="payment-empty-state">Loading payment history...</div>
                ) : paymentHistoryError ? (
                  <Alert variant="warning" className="mb-0">{paymentHistoryError}</Alert>
                ) : paymentHistory.length === 0 ? (
                  <div className="payment-empty-state">
                    <h5>No payments yet</h5>
                    <p>Recorded payments will appear here with amount, date, and balance details.</p>
                  </div>
                ) : filteredPayments.length === 0 ? (
                  <div className="payment-empty-state">
                    <h5>No matching payments</h5>
                    <p>Try a different history filter.</p>
                  </div>
                ) : (
                  <div className="payment-history-list">
                    {filteredPayments.map((payment) => {
                      const loan = payment.loan || {};
                      return (
                        <div key={payment.id} className={`payment-history-row ${payment.is_late ? 'late' : 'on-time'}`}>
                          <div className="payment-history-main">
                            <div>
                              <strong>Payment #{payment.id}</strong>
                              <span>Loan #{loan.id || 'N/A'} - {payment.payment_date ? new Date(payment.payment_date).toLocaleString() : 'N/A'}</span>
                            </div>
                            <span className={`payment-status-pill ${payment.is_late ? 'overdue' : 'paid'}`}>
                              {payment.is_late ? 'Late' : 'On time'}
                            </span>
                          </div>
                          <div className="payment-history-meta">
                            <div>
                              <span>Amount</span>
                              <strong>{formatCurrency(payment.amount_paid)}</strong>
                            </div>
                            <div>
                              <span>Remaining</span>
                              <strong>{formatCurrency(loan.remaining_balance)}</strong>
                            </div>
                            <div>
                              <span>Status</span>
                              <strong>{loan.status || 'N/A'}</strong>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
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
            <Alert variant="info">
              Pay exactly {focusedSchedule ? formatCurrency(getDisplayScheduleAmount(focusedSchedule)) : 'the displayed installment amount'} for this installment. Partial or extra payments are not accepted.
            </Alert>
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
      </div>
    );
  };

  const renderHomeDashboard = () => {
    const { nextSchedule, pendingCount, overdueCount } = getUpcomingPaymentSummary();
    const nextScheduleLoanProgress = nextSchedule?.loan ? calculateLoanProgress(nextSchedule.loan) : { percentPaid: 0 };
    const nextPaymentStatus = String(nextSchedule?.status || '').toUpperCase();
    const nextPaymentBadge = nextPaymentStatus === 'OVERDUE' ? 'Overdue' : nextSchedule ? 'Upcoming' : 'Clear';
    const nextPaymentBadgeClass = nextPaymentStatus === 'OVERDUE' ? 'bg-danger' : nextSchedule ? 'bg-warning text-dark' : 'bg-success';
    const getApplicationActivityMeta = (app) => {
      const status = String(app.status || '').toUpperCase();
      if (status === 'PENDING') {
        return {
          detail: `${loanTypeLabels[app.loan_type] || 'Loan application'} - awaiting GM review`,
          badge: 'Pending review',
          badgeClass: 'bg-warning text-dark',
        };
      }
      if (status === 'APPROVED') {
        return {
          detail: `${loanTypeLabels[app.loan_type] || 'Loan application'} - approved by GM`,
          badge: 'Application approved',
          badgeClass: 'bg-success',
        };
      }
      if (status === 'REJECTED') {
        return {
          detail: `${loanTypeLabels[app.loan_type] || 'Loan application'} - rejected`,
          badge: 'Rejected',
          badgeClass: 'bg-danger',
        };
      }
      return {
        detail: `${loanTypeLabels[app.loan_type] || 'Loan application'} - ${app.status || 'Submitted'}`,
        badge: app.status || 'Submitted',
        badgeClass: 'bg-light text-dark',
      };
    };
    const recentActivity = [
      ...applications.slice(0, 2).map((app) => {
        const meta = getApplicationActivityMeta(app);
        return {
          key: `app-${app.id}`,
          title: `Application #${app.id}`,
          detail: meta.detail,
          badge: meta.badge,
          badgeClass: meta.badgeClass,
          onClick: () => {
            setSelectedLoan(app);
            setShowLoanModal(true);
          },
        };
      }),
      ...recentLoans.slice(0, 2).map((loan) => ({
        key: `loan-${loan.id}`,
        title: `Loan #${loan.id}`,
        detail: `Principal: PHP ${parseFloat(loan.principal || 0).toFixed(2)} - ${loan.status}`,
        badge: loan.status,
        badgeClass: loan.status === 'COMPLETED' ? 'bg-success' : loan.status === 'DEFAULTED' ? 'bg-danger' : 'bg-primary',
        onClick: () => {
          setSelectedLoan(loan);
          setShowLoanModal(true);
        },
      })),
    ].slice(0, 4);

    return (
      <div className="member-home">
        <Card className={`member-payment-hero shadow-sm ${nextPaymentStatus === 'OVERDUE' ? 'is-overdue' : ''}`}>
          <Card.Body>
            <div className="member-payment-hero__top">
              <div>
                <div className="member-home-eyebrow">Payment Priority</div>
                <h2>{nextSchedule ? 'Next Payment Due' : 'No Upcoming Payments'}</h2>
                <p>
                  {nextSchedule
                    ? 'Stay on track by reviewing your next scheduled installment.'
                    : 'You have no pending payment schedules right now.'}
                </p>
              </div>
              <span className={`badge rounded-pill ${nextPaymentBadgeClass}`}>{nextPaymentBadge}</span>
            </div>

            {paymentSchedulesLoading ? (
              <div className="member-payment-hero__empty">Loading payment schedule...</div>
            ) : paymentSchedulesError ? (
              <Alert variant="warning" className="mt-3 mb-0">{paymentSchedulesError}</Alert>
            ) : nextSchedule ? (
              <>
                <div className="member-payment-grid">
                  <div>
                    <span>Amount Due</span>
                    <strong>&#8369;{parseFloat(nextSchedule.amount_due || 0).toFixed(2)}</strong>
                  </div>
                  <div>
                    <span>Due Date</span>
                    <strong>{new Date(nextSchedule.due_date).toLocaleDateString()}</strong>
                  </div>
                  <div>
                    <span>Loan</span>
                    <strong>#{nextSchedule.loan?.id || 'N/A'}</strong>
                  </div>
                  <div>
                    <span>Open Items</span>
                    <strong>{pendingCount} pending</strong>
                  </div>
                </div>

                {nextSchedule.loan && (
                  <div className="member-payment-progress">
                    <div className="d-flex justify-content-between align-items-center gap-3 flex-wrap">
                      <span>{nextSchedule.loan?.application?.loan_type ? `${loanTypeLabels[nextSchedule.loan.application.loan_type] || 'Loan'} payoff` : 'Loan payoff'}</span>
                      <strong>{nextScheduleLoanProgress.percentPaid}% paid</strong>
                    </div>
                    <div className="payment-progress-bar mt-2">
                      <div className="payment-progress-fill" style={{ width: `${nextScheduleLoanProgress.percentPaid}%` }} />
                    </div>
                  </div>
                )}

                <div className="member-payment-actions">
                  <Button variant="primary" onClick={() => setShowGCashModal(true)}>
                    Pay with GCash
                  </Button>
                  <Button variant="outline-secondary" onClick={() => setActiveSection('payments')}>
                    View Payments
                  </Button>
                  {overdueCount > 0 && <span className="text-danger fw-semibold">{overdueCount} overdue</span>}
                </div>
              </>
            ) : (
              <div className="member-payment-hero__empty">
                New schedules will appear here after a loan is approved.
              </div>
            )}
          </Card.Body>
        </Card>

        <Row className={`g-3 mb-4 tour-target-dashboard-summary ${getTourClass('dashboard-summary')}`}>
          <Col xs={6} lg={3}>
            <Card className="member-summary-card compact shadow-sm">
              <Card.Body>
                <Card.Title>Active Loans</Card.Title>
                <h3>{totalLoans}</h3>
              </Card.Body>
            </Card>
          </Col>
          <Col xs={6} lg={3}>
            <Card className="member-summary-card compact shadow-sm">
              <Card.Body>
                <Card.Title>Outstanding</Card.Title>
                <h3>&#8369;{outstanding.toFixed(2)}</h3>
              </Card.Body>
            </Card>
          </Col>
          <Col xs={6} lg={3}>
            <Card className="member-summary-card compact shadow-sm">
              <Card.Body>
                <Card.Title>Pending Apps</Card.Title>
                <h3>{pendingApps.length}</h3>
              </Card.Body>
            </Card>
          </Col>
          <Col xs={6} lg={3}>
            <Card className="member-summary-card compact shadow-sm">
              <Card.Body>
                <Card.Title>Unread</Card.Title>
                <h3>{unreadNotificationCount}</h3>
              </Card.Body>
            </Card>
          </Col>
        </Row>

        <Row className="g-3 align-items-stretch">
          <Col xs={12} xl={7}>
            <Card className="shadow-sm h-100 member-activity-card">
              <Card.Header>Recent Activity</Card.Header>
              <Card.Body>
                {recentActivity.length === 0 ? (
                  <div className="text-muted">Applications, loans, and payment events will appear here.</div>
                ) : (
                  <div className="member-activity-list">
                    {recentActivity.map((item) => (
                      <button key={item.key} type="button" className="member-activity-item" onClick={item.onClick}>
                        <span className="member-activity-dot" aria-hidden="true" />
                        <span>
                          <strong>{item.title}</strong>
                          <small>{item.detail}</small>
                        </span>
                        <span className={`badge ${item.badgeClass || 'bg-light text-dark'}`}>{item.badge}</span>
                      </button>
                    ))}
                  </div>
                )}
              </Card.Body>
            </Card>
          </Col>
          <Col xs={12} xl={5} className={`tour-target-quick-actions ${getTourClass('quick-actions')}`}>
            <Card className="shadow-sm h-100 quick-actions-card member-home-actions">
              <Card.Header>Quick Actions</Card.Header>
              <Card.Body>
                <Button variant="primary" className="w-100 mb-2 quick-action-btn quick-action-btn-primary" onClick={() => setActiveSection('apply')}>
                  Apply for New Loan
                </Button>
                <Button variant="outline-secondary" className="w-100 mb-2 quick-action-btn" onClick={() => setActiveSection('my_loans')}>
                  View My Loans
                </Button>
                <Button variant="outline-secondary" className="w-100 mb-2 quick-action-btn" onClick={() => setActiveSection('notifications')}>
                  Notifications
                </Button>
                <Button variant="outline-secondary" className="w-100 quick-action-btn" onClick={() => setActiveSection('profile')}>
                  Update Profile
                </Button>
              </Card.Body>
            </Card>
          </Col>
        </Row>
      </div>
    );
  };

  const renderSectionContent = () => {
    if (memberSection === 'dashboard') {
      return renderHomeDashboard();
    }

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

  const renderWalkthrough = () => {
    if (!showWalkthrough || !currentWalkthroughStep) return null;

    const isFirstStep = walkthroughStep === 0;
    const isLastStep = walkthroughStep + 1 === walkthroughSteps.length;

    return (
      <div className="walkthrough-layer" role="dialog" aria-modal="false" aria-labelledby="walkthrough-title">
        <div className="walkthrough-scrim" onClick={completeWalkthrough} />
        <div className="walkthrough-card">
          <div className="walkthrough-card__header">
            <div>
              <div className="walkthrough-card__eyebrow">Step {walkthroughStep + 1} of {walkthroughSteps.length}</div>
              <h3 id="walkthrough-title">{currentWalkthroughStep.title}</h3>
            </div>
            <button type="button" className="walkthrough-card__close" onClick={completeWalkthrough} aria-label="Close walkthrough">
              &times;
            </button>
          </div>

          <p className="walkthrough-card__copy">{currentWalkthroughStep.description}</p>

          <div className="walkthrough-steps" aria-label="Walkthrough steps">
            {walkthroughSteps.map((step, index) => (
              <button
                type="button"
                key={step.title}
                className={`walkthrough-step-dot ${index === walkthroughStep ? 'active' : ''}`}
                onClick={() => goToWalkthroughStep(index)}
                aria-label={`Go to step ${index + 1}: ${step.title}`}
                aria-current={index === walkthroughStep ? 'step' : undefined}
              />
            ))}
          </div>

          <div className="walkthrough-card__actions">
            <Button variant="outline-secondary" onClick={completeWalkthrough}>
              Skip
            </Button>
            <div className="d-flex gap-2">
              <Button variant="secondary" onClick={prevWalkthroughStep} disabled={isFirstStep}>
                Back
              </Button>
              <Button variant="primary" onClick={nextWalkthroughStep}>
                {isLastStep ? 'Finish' : 'Next'}
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="member-dashboard">
      <div className="mobile-top-bar d-lg-none">
        <div className="mobile-top-bar__label">{MEMBER_SECTION_LABELS[memberSection]}</div>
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
              {MEMBER_SECTIONS.map(({ key, label, tourTarget, icon }) => (
                <Nav.Link
                  key={key}
                  active={memberSection === key}
                  onClick={() => setActiveSection(key)}
                  className={`position-relative ${tourTarget ? `tour-target-${tourTarget}` : ''} ${memberSection === key ? 'active' : ''} ${tourTarget ? getTourClass(tourTarget) : ''}`.trim()}
                >
                  <span className="nav-icon" aria-hidden>
                    <MemberNavIcon icon={icon} />
                  </span>
                  <span className="nav-text">{label}</span>
                  {key === 'notifications' && unreadNotificationCount > 0 && (
                    <span
                      className="notification-dot"
                      aria-label={`${unreadNotificationCount} unread notifications`}
                      title={`${unreadNotificationCount} unread notifications`}
                    >
                      <span className="visually-hidden">{unreadNotificationCount} unread notifications</span>
                    </span>
                  )}
                </Nav.Link>
              ))}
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
      {renderWalkthrough()}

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
        {MEMBER_SECTIONS.map(({ key, label, icon, tourTarget }) => (
          <button
            key={key}
            type="button"
            className={`mb-nav-link ${tourTarget ? `tour-target-${tourTarget}` : ''} ${memberSection === key ? 'active' : ''} ${key === 'notifications' ? 'position-relative' : ''} ${tourTarget ? getTourClass(tourTarget) : ''}`.trim()}
            onClick={() => setActiveSection(key)}
            aria-label={label}
            aria-current={memberSection === key ? 'page' : undefined}
          >
            <MemberNavIcon icon={icon} />
            {key === 'notifications' && unreadNotificationCount > 0 && (
              <span className="mb-badge badge bg-danger">{unreadNotificationCount > 9 ? '9+' : unreadNotificationCount}</span>
            )}
          </button>
        ))}
      </div>
    </div>
  );
};

export default MemberDashboard;

