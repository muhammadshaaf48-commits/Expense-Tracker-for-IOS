import XCTest
@testable import SpendWise

final class FinancialCalculatorTests: XCTestCase {

    func testAvailableBalanceCalculation() {
        let now = Date()
        let transactions = [
            Transaction(title: "Salary", amount: Decimal(3000), type: .income, category: .salary, date: now),
            Transaction(title: "Groceries", amount: Decimal(250.50), type: .expense, category: .foodAndDining, date: now),
            Transaction(title: "Transit", amount: Decimal(49.50), type: .expense, category: .transportation, date: now)
        ]

        let balance = FinancialCalculator.availableBalance(startingBalance: Decimal(500), transactions: transactions)
        XCTAssertEqual(balance, Decimal(3200))
    }

    func testMonthlyNetSavingsCalculation() {
        let now = Date()
        let lastMonth = DateHelpers.addingMonths(-1, to: now)

        let transactions = [
            Transaction(title: "Paycheck", amount: Decimal(4000), type: .income, category: .salary, date: now),
            Transaction(title: "Rent", amount: Decimal(1500), type: .expense, category: .billsAndUtilities, date: now),
            Transaction(title: "Old Expense", amount: Decimal(999), type: .expense, category: .shopping, date: lastMonth)
        ]

        let netSavings = FinancialCalculator.monthlyNetSavings(transactions: transactions, month: now)
        XCTAssertEqual(netSavings, Decimal(2500))
    }

    func testBudgetRemainingAndUtilization() {
        let budgetAmount = Decimal(1000)
        let spent = Decimal(650)

        let remaining = FinancialCalculator.budgetRemaining(budgetAmount: budgetAmount, spent: spent)
        let utilization = FinancialCalculator.budgetUtilization(budgetAmount: budgetAmount, spent: spent)

        XCTAssertEqual(remaining, Decimal(350))
        XCTAssertEqual(utilization, 65.0, accuracy: 0.001)
    }

    func testZeroBudgetDoesNotDivideByZero() {
        let utilization = FinancialCalculator.budgetUtilization(budgetAmount: .zero, spent: Decimal(200))
        XCTAssertEqual(utilization, 0.0)
    }

    func testSavingsProgressCalculationAndZeroTargetGuard() {
        let progress = FinancialCalculator.savingsProgress(currentAmount: Decimal(450), targetAmount: Decimal(1200))
        XCTAssertEqual(progress, 37.5, accuracy: 0.001)

        let zeroTargetProgress = FinancialCalculator.savingsProgress(currentAmount: Decimal(100), targetAmount: .zero)
        XCTAssertEqual(zeroTargetProgress, 0.0)
    }

    func testCurrencyFormattingChangesSymbolOnlyWithoutFXConversion() {
        let amount = Decimal(1250.5)
        XCTAssertEqual(CurrencyFormatter.format(amount, currency: .usd), "$1,250.50")
        XCTAssertEqual(CurrencyFormatter.format(amount, currency: .gbp), "£1,250.50")
        XCTAssertEqual(CurrencyFormatter.format(amount, currency: .eur), "€1,250.50")
        XCTAssertEqual(CurrencyFormatter.format(amount, currency: .pkr), "Rs. 1,250.50")
        XCTAssertEqual(CurrencyFormatter.format(amount, currency: .aud), "A$1,250.50")
        XCTAssertEqual(CurrencyFormatter.format(amount, currency: .cad), "C$1,250.50")
    }

    func testExpenseBreakdownPercentagesSumToHundred() {
        let now = Date()
        let transactions = [
            Transaction(title: "Lunch", amount: Decimal(25), type: .expense, category: .foodAndDining, date: now),
            Transaction(title: "Train", amount: Decimal(75), type: .expense, category: .transportation, date: now)
        ]

        let breakdown = FinancialCalculator.expenseBreakdown(transactions: transactions, month: now)
        XCTAssertEqual(breakdown.count, 2)
        XCTAssertEqual(breakdown.first?.category, .transportation)
        XCTAssertEqual(breakdown.first?.percentage ?? 0, 75.0, accuracy: 0.001)
        XCTAssertEqual(breakdown.last?.percentage ?? 0, 25.0, accuracy: 0.001)
    }
}
