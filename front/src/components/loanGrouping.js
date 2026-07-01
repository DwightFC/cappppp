export const calculateLoanSummary = (application = {}) => {
  const principal = parseFloat(application.amount_requested || 0);
  const duration = Math.max(1, parseInt(application.duration_months ?? application.duration ?? 12, 10) || 12);
  const monthlyRate = 0.01;
  const interestType = String(application.interest_type || application.interestType || 'flat').toLowerCase();
  const isDiminishing = interestType === 'diminishing';

  let interest = principal * monthlyRate * duration;
  let totalPayable = principal + interest;
  let monthlyPayment = duration > 0 ? totalPayable / duration : 0;
  let installmentSchedule = [];

  if (isDiminishing && duration > 0) {
    let remainingBalance = principal;
    const fixedPrincipalPortion = principal / duration;

    installmentSchedule = Array.from({ length: duration }, (_, index) => {
      const installmentNumber = index + 1;
      const interestForInstallment = remainingBalance * monthlyRate;
      const installment = fixedPrincipalPortion + interestForInstallment;
      remainingBalance = Math.max(0, remainingBalance - fixedPrincipalPortion);

      return {
        installmentNumber,
        installment,
        principalPortion: fixedPrincipalPortion,
        interestForInstallment,
        remainingBalance,
      };
    });

    const installmentTotal = installmentSchedule.reduce((sum, item) => sum + item.installment, 0);
    interest = Math.max(0, installmentTotal - principal);
    totalPayable = principal + interest;
    monthlyPayment = installmentSchedule[0]?.installment ?? 0;
  }

  return {
    principal,
    interest,
    totalPayable,
    monthlyPayment,
    isDiminishing,
    installmentSchedule,
    interestLabel: isDiminishing ? 'Interest (1% diminishing):' : 'Interest (1% flat):',
  };
};

export const isCompletedLoanApplication = (application = {}, applicationPayments = {}) => {
  const { totalPayable } = calculateLoanSummary(application);
  const amountPaid = parseFloat(applicationPayments[application.id] || 0);
  return totalPayable > 0 && amountPaid >= totalPayable;
};

export const groupLoanApplicationsByBorrower = (applications = []) => {
  const groups = new Map();

  applications.forEach((application) => {
    const borrowerKey = application.member_id ?? application.user ?? application.username ?? 'UNKNOWN';
    const borrowerName = application.user || application.username || 'Unknown';

    if (!groups.has(borrowerKey)) {
      groups.set(borrowerKey, {
        borrowerKey,
        borrowerName,
        applications: [],
      });
    }

    groups.get(borrowerKey).applications.push(application);
  });

  return Array.from(groups.values()).map((group) => ({
    ...group,
    applications: [...group.applications].sort((a, b) => {
      const aDate = new Date(a.applied_at || a.created_at || 0).getTime();
      const bDate = new Date(b.applied_at || b.created_at || 0).getTime();
      return bDate - aDate;
    }),
  })).sort((a, b) => {
    const aDate = new Date(a.applications[0]?.applied_at || a.applications[0]?.created_at || 0).getTime();
    const bDate = new Date(b.applications[0]?.applied_at || b.applications[0]?.created_at || 0).getTime();
    return bDate - aDate;
  });
};
