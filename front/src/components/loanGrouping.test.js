import { calculateLoanSummary, groupLoanApplicationsByBorrower, isCompletedLoanApplication } from './loanGrouping';

describe('groupLoanApplicationsByBorrower', () => {
  it('groups applications from the same borrower into one record and keeps the latest application first', () => {
    const applications = [
      { id: 1, member_id: 10, user: 'Jane', amount_requested: 1000, applied_at: '2024-01-01T00:00:00Z', status: 'PENDING' },
      { id: 2, member_id: 10, user: 'Jane', amount_requested: 2000, applied_at: '2024-02-01T00:00:00Z', status: 'APPROVED' },
      { id: 3, member_id: 20, user: 'John', amount_requested: 3000, applied_at: '2024-03-01T00:00:00Z', status: 'PENDING' },
    ];

    const grouped = groupLoanApplicationsByBorrower(applications);

    expect(grouped).toHaveLength(2);
    expect(grouped[0].borrowerName).toBe('John');
    expect(grouped[0].applications).toHaveLength(1);
    expect(grouped[0].applications[0].id).toBe(3);
    expect(grouped[1].borrowerName).toBe('Jane');
  });
});

describe('calculateLoanSummary', () => {
  it('uses a diminishing-rate estimate when the application requests it', () => {
    const application = { amount_requested: 1000, interest_type: 'diminishing' };
    const summary = calculateLoanSummary(application);

    expect(summary.isDiminishing).toBe(true);
    expect(summary.totalPayable).toBe(1065);
    expect(summary.installmentSchedule).toHaveLength(12);
    expect(summary.installmentSchedule[0].installment).toBeCloseTo(93.3333333333);
    expect(summary.installmentSchedule[11].installment).toBeCloseTo(84.1666666667);
    expect(summary.monthlyPayment).toBeCloseTo(summary.installmentSchedule[0].installment);
  });
});

describe('isCompletedLoanApplication', () => {
  it('treats fully paid approved applications as completed', () => {
    const application = { id: 7, status: 'APPROVED', amount_requested: 1000 };

    expect(isCompletedLoanApplication(application, { 7: 1200 })).toBe(true);
    expect(isCompletedLoanApplication({ ...application, status: 'PENDING' }, { 7: 100 })).toBe(false);
  });
});
