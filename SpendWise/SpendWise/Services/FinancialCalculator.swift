import Foundation

// MARK: - Analytics & Calculation Models

struct CategorySpending: Identifiable, Hashable {
    let category: TransactionCategory
    let amount: Decimal
    let percentage: Double
    let transactionCount: Int

    var id: String { category.rawValue }
    var doubleAmount: Double { NSDecimalNumber(decimal: amount).doubleValue }
}

struct MonthlyCashFlow: Identifiable, Hashable {
    let monthDate: Date
    let monthLabel: String
    let income: Decimal
    let expense: Decimal

    var id: String { DateHelpers.monthIdentifier(for: monthDate) }
    var netSavings: Decimal { income - expense }
    var incomeDouble: Double { NSDecimalNumber(decimal: income).doubleValue }
    var expenseDouble: Double { NSDecimalNumber(decimal: expense).doubleValue }
}

struct DailySpendingPoint: Identifiable, Hashable {
    let day: Int
    let date: Date
    let amount: Decimal

    var id: Int { day }
    var doubleAmount: Double { NSDecimalNumber(decimal: amount).doubleValue }
}

struct BudgetStatus: Identifiable {
    let budget: Budget
    let spent: Decimal
    let remaining: Decimal
    let utilizationPercentage: Double

    var id: UUID { budget.id }

    var isApproachingLimit: Bool {
        utilizationPercentage >= 80 && utilizationPercentage < 100
    }

    var isExceeded: Bool {
        utilizationPercentage >= 100 && budget.budgetAmount > 0 && spent > budget.budgetAmount
    }

    var isAtOrOverLimit: Bool {
        utilizationPercentage >= 100 && budget.budgetAmount > 0
    }
}

// MARK: - Financial Calculator

enum FinancialCalculator {

    // MARK: Core Balances

    static func totalIncome(transactions: [Transaction]) -> Decimal {
        transactions
            .filter { $0.type == .income }
            .reduce(Decimal.zero) { $0 + $1.amount }
    }

    static func totalExpenses(transactions: [Transaction]) -> Decimal {
        transactions
            .filter { $0.type == .expense }
            .reduce(Decimal.zero) { $0 + $1.amount }
    }

    /// Available Balance = Starting Balance + Total Income - Total Expenses
    static func availableBalance(startingBalance: Decimal, transactions: [Transaction]) -> Decimal {
        startingBalance + totalIncome(transactions: transactions) - totalExpenses(transactions: transactions)
    }

    // MARK: Monthly Aggregates

    static func transactions(inMonth month: Date, from transactions: [Transaction]) -> [Transaction] {
        transactions.filter { DateHelpers.isSameMonth($0.date, month) }
    }

    static func monthlyIncome(transactions: [Transaction], month: Date) -> Decimal {
        self.transactions(inMonth: month, from: transactions)
            .filter { $0.type == .income }
            .reduce(Decimal.zero) { $0 + $1.amount }
    }

    static func monthlyExpenses(transactions: [Transaction], month: Date) -> Decimal {
        self.transactions(inMonth: month, from: transactions)
            .filter { $0.type == .expense }
            .reduce(Decimal.zero) { $0 + $1.amount }
    }

    /// Monthly Net Savings = Monthly Income - Monthly Expenses
    static func monthlyNetSavings(transactions: [Transaction], month: Date) -> Decimal {
        monthlyIncome(transactions: transactions, month: month)
        - monthlyExpenses(transactions: transactions, month: month)
    }

    static func categoryExpenses(
        transactions: [Transaction],
        category: TransactionCategory,
        month: Date
    ) -> Decimal {
        self.transactions(inMonth: month, from: transactions)
            .filter { $0.type == .expense && $0.category == category }
            .reduce(Decimal.zero) { $0 + $1.amount }
    }

    // MARK: Budget Calculations

    /// Budget Remaining = Budget Amount - Category Expenses
    static func budgetRemaining(budgetAmount: Decimal, spent: Decimal) -> Decimal {
        budgetAmount - spent
    }

    /// Budget Utilization = (Category Expenses / Budget Amount) * 100
    static func budgetUtilization(budgetAmount: Decimal, spent: Decimal) -> Double {
        guard budgetAmount > 0 else { return 0 }
        let ratio = NSDecimalNumber(decimal: spent).doubleValue / NSDecimalNumber(decimal: budgetAmount).doubleValue
        guard ratio.isFinite else { return 0 }
        return max(0, ratio * 100.0)
    }

    static func evaluateBudget(_ budget: Budget, transactions: [Transaction]) -> BudgetStatus {
        let monthDate = budget.monthDate
        let spent: Decimal
        if let category = budget.category {
            spent = categoryExpenses(transactions: transactions, category: category, month: monthDate)
        } else {
            spent = monthlyExpenses(transactions: transactions, month: monthDate)
        }
        let remaining = budgetRemaining(budgetAmount: budget.budgetAmount, spent: spent)
        let utilization = budgetUtilization(budgetAmount: budget.budgetAmount, spent: spent)
        return BudgetStatus(
            budget: budget,
            spent: spent,
            remaining: remaining,
            utilizationPercentage: utilization
        )
    }

    // MARK: Savings Goal Calculations

    /// Savings Progress = (Current Savings / Target Amount) * 100
    static func savingsProgress(currentAmount: Decimal, targetAmount: Decimal) -> Double {
        guard targetAmount > 0 else { return 0 }
        let current = max(0, NSDecimalNumber(decimal: currentAmount).doubleValue)
        let target = NSDecimalNumber(decimal: targetAmount).doubleValue
        let pct = (current / target) * 100.0
        guard pct.isFinite else { return 0 }
        return min(max(pct, 0), 100.0)
    }

    // MARK: Analytics Breakdown & Trends

    static func expenseBreakdown(transactions: [Transaction], month: Date) -> [CategorySpending] {
        let monthlyExpensesList = self.transactions(inMonth: month, from: transactions)
            .filter { $0.type == .expense }

        let total = monthlyExpensesList.reduce(Decimal.zero) { $0 + $1.amount }
        guard total > 0 else { return [] }

        let totalDouble = NSDecimalNumber(decimal: total).doubleValue
        var grouped: [TransactionCategory: (amount: Decimal, count: Int)] = [:]

        for tx in monthlyExpensesList {
            let current = grouped[tx.category] ?? (Decimal.zero, 0)
            grouped[tx.category] = (current.amount + tx.amount, current.count + 1)
        }

        return grouped.map { category, stats in
            let amountDouble = NSDecimalNumber(decimal: stats.amount).doubleValue
            let pct = totalDouble > 0 ? (amountDouble / totalDouble) * 100.0 : 0
            return CategorySpending(
                category: category,
                amount: stats.amount,
                percentage: pct.isFinite ? pct : 0,
                transactionCount: stats.count
            )
        }
        .sorted { $0.amount > $1.amount }
    }

    static func monthlyTrend(
        transactions: [Transaction],
        endingMonth: Date,
        monthsCount: Int = 6
    ) -> [MonthlyCashFlow] {
        guard monthsCount > 0 else { return [] }
        return (0..<monthsCount).reversed().map { offset in
            let targetMonth = DateHelpers.addingMonths(-offset, to: endingMonth)
            return MonthlyCashFlow(
                monthDate: targetMonth,
                monthLabel: DateHelpers.shortMonthTitle(for: targetMonth),
                income: monthlyIncome(transactions: transactions, month: targetMonth),
                expense: monthlyExpenses(transactions: transactions, month: targetMonth)
            )
        }
    }

    static func dailySpending(transactions: [Transaction], month: Date) -> [DailySpendingPoint] {
        let calendar = Calendar.current
        let start = DateHelpers.startOfMonth(for: month, calendar: calendar)
        let daysCount = DateHelpers.daysInMonth(for: month, calendar: calendar)
        let monthlyExpensesList = self.transactions(inMonth: month, from: transactions)
            .filter { $0.type == .expense }

        var byDay: [Int: Decimal] = [:]
        for tx in monthlyExpensesList {
            let day = calendar.component(.day, from: tx.date)
            byDay[day, default: Decimal.zero] += tx.amount
        }

        return (1...daysCount).compactMap { day in
            guard let date = calendar.date(byAdding: .day, value: day - 1, to: start) else { return nil }
            return DailySpendingPoint(
                day: day,
                date: date,
                amount: byDay[day] ?? Decimal.zero
            )
        }
    }

    static func averageDailySpending(transactions: [Transaction], month: Date) -> Decimal {
        let totalExpense = monthlyExpenses(transactions: transactions, month: month)
        guard totalExpense > 0 else { return .zero }
        let days = Decimal(DateHelpers.elapsedDaysInMonth(for: month))
        guard days > 0 else { return .zero }
        var result = Decimal.zero
        var dividend = totalExpense
        var divisor = days
        NSDecimalDivide(&result, &dividend, &divisor, .bankers)
        return result
    }

    static func monthOverMonthExpenseChange(transactions: [Transaction], currentMonth: Date) -> Double? {
        let currentExpense = monthlyExpenses(transactions: transactions, month: currentMonth)
        let previousMonth = DateHelpers.addingMonths(-1, to: currentMonth)
        let previousExpense = monthlyExpenses(transactions: transactions, month: previousMonth)

        guard previousExpense > 0 else { return nil }
        let curr = NSDecimalNumber(decimal: currentExpense).doubleValue
        let prev = NSDecimalNumber(decimal: previousExpense).doubleValue
        let change = ((curr - prev) / prev) * 100.0
        return change.isFinite ? change : nil
    }
}
