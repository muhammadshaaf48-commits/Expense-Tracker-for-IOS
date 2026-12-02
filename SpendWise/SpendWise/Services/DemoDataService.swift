import Foundation
import SwiftData

/// Provides explicitly user-triggered sample records for presentation or evaluation.
/// Never invoked automatically on app launch.
enum DemoDataService {

    @MainActor
    static func loadDemoData(into context: ModelContext, settings: UserSettings) {
        let calendar = Calendar.current
        let now = Date()

        func date(monthsAgo: Int, day: Int) -> Date {
            let monthBase = DateHelpers.addingMonths(-monthsAgo, to: now, calendar: calendar)
            let maxDays = DateHelpers.daysInMonth(for: monthBase, calendar: calendar)
            let safeDay = min(max(1, day), maxDays)
            var components = calendar.dateComponents([.year, .month], from: monthBase)
            components.day = safeDay
            components.hour = 12
            return calendar.date(from: components) ?? now
        }

        let sampleTransactions: [Transaction] = [
            // Current month
            Transaction(title: "Monthly Salary", amount: Decimal(4800), type: .income, category: .salary, date: date(monthsAgo: 0, day: 1), paymentMethod: .bankTransfer, note: "Primary paycheck"),
            Transaction(title: "UI Design Retainer", amount: Decimal(950), type: .income, category: .freelancing, date: date(monthsAgo: 0, day: 6), paymentMethod: .bankTransfer, note: "Client sprint"),
            Transaction(title: "Apartment Rent & Utilities", amount: Decimal(1450), type: .expense, category: .billsAndUtilities, date: date(monthsAgo: 0, day: 2), paymentMethod: .bankTransfer),
            Transaction(title: "Whole Foods Market", amount: Decimal(148.60), type: .expense, category: .foodAndDining, date: date(monthsAgo: 0, day: 4), paymentMethod: .creditCard),
            Transaction(title: "Metro Transit Pass", amount: Decimal(76.00), type: .expense, category: .transportation, date: date(monthsAgo: 0, day: 5), paymentMethod: .digitalWallet),
            Transaction(title: "Running Shoes", amount: Decimal(135.00), type: .expense, category: .shopping, date: date(monthsAgo: 0, day: 8), paymentMethod: .debitCard),
            Transaction(title: "Coffee & Lunch", amount: Decimal(34.50), type: .expense, category: .foodAndDining, date: date(monthsAgo: 0, day: 10), paymentMethod: .digitalWallet),
            Transaction(title: "Online Swift Course", amount: Decimal(89.00), type: .expense, category: .education, date: date(monthsAgo: 0, day: 11), paymentMethod: .creditCard),
            Transaction(title: "Pharmacy & Checkup", amount: Decimal(62.00), type: .expense, category: .healthcare, date: date(monthsAgo: 0, day: 12), paymentMethod: .debitCard),

            // 1 Month Ago
            Transaction(title: "Monthly Salary", amount: Decimal(4800), type: .income, category: .salary, date: date(monthsAgo: 1, day: 1), paymentMethod: .bankTransfer),
            Transaction(title: "Dividend Payout", amount: Decimal(210), type: .income, category: .investments, date: date(monthsAgo: 1, day: 14), paymentMethod: .bankTransfer),
            Transaction(title: "Apartment Rent & Utilities", amount: Decimal(1420), type: .expense, category: .billsAndUtilities, date: date(monthsAgo: 1, day: 2), paymentMethod: .bankTransfer),
            Transaction(title: "Groceries & Dining", amount: Decimal(420), type: .expense, category: .foodAndDining, date: date(monthsAgo: 1, day: 15), paymentMethod: .creditCard),
            Transaction(title: "Weekend Rail Trip", amount: Decimal(240), type: .expense, category: .travel, date: date(monthsAgo: 1, day: 20), paymentMethod: .creditCard),
            Transaction(title: "Cinema & Streaming", amount: Decimal(75), type: .expense, category: .entertainment, date: date(monthsAgo: 1, day: 22), paymentMethod: .digitalWallet),

            // 2 Months Ago
            Transaction(title: "Monthly Salary", amount: Decimal(4650), type: .income, category: .salary, date: date(monthsAgo: 2, day: 1), paymentMethod: .bankTransfer),
            Transaction(title: "Apartment Rent & Utilities", amount: Decimal(1410), type: .expense, category: .billsAndUtilities, date: date(monthsAgo: 2, day: 2), paymentMethod: .bankTransfer),
            Transaction(title: "Groceries & Restaurants", amount: Decimal(390), type: .expense, category: .foodAndDining, date: date(monthsAgo: 2, day: 12), paymentMethod: .debitCard),
            Transaction(title: "Fuel & Rideshare", amount: Decimal(145), type: .expense, category: .transportation, date: date(monthsAgo: 2, day: 18), paymentMethod: .digitalWallet),

            // 3 Months Ago
            Transaction(title: "Monthly Salary", amount: Decimal(4650), type: .income, category: .salary, date: date(monthsAgo: 3, day: 1), paymentMethod: .bankTransfer),
            Transaction(title: "Rent & Electricity", amount: Decimal(1395), type: .expense, category: .billsAndUtilities, date: date(monthsAgo: 3, day: 2), paymentMethod: .bankTransfer),
            Transaction(title: "Wardrobe Refresh", amount: Decimal(310), type: .expense, category: .shopping, date: date(monthsAgo: 3, day: 16), paymentMethod: .creditCard)
        ]

        for tx in sampleTransactions {
            context.insert(tx)
        }

        let currentMonth = DateHelpers.startOfMonth(for: now)
        let sampleBudgets: [Budget] = [
            Budget(category: nil, budgetAmount: Decimal(2800), month: currentMonth),
            Budget(category: .foodAndDining, budgetAmount: Decimal(450), month: currentMonth),
            Budget(category: .billsAndUtilities, budgetAmount: Decimal(1500), month: currentMonth),
            Budget(category: .shopping, budgetAmount: Decimal(250), month: currentMonth),
            Budget(category: .transportation, budgetAmount: Decimal(150), month: currentMonth)
        ]

        for budget in sampleBudgets {
            context.insert(budget)
        }

        let sampleGoals: [SavingsGoal] = [
            SavingsGoal(
                goalTitle: "New MacBook Pro",
                targetAmount: Decimal(2400),
                currentAmount: Decimal(900),
                targetDate: calendar.date(byAdding: .month, value: 5, to: now) ?? now
            ),
            SavingsGoal(
                goalTitle: "Emergency Fund",
                targetAmount: Decimal(10000),
                currentAmount: Decimal(6400),
                targetDate: calendar.date(byAdding: .month, value: 12, to: now) ?? now
            )
        ]

        for goal in sampleGoals {
            context.insert(goal)
        }

        if settings.startingBalance == 0 {
            settings.startingBalance = Decimal(2500)
        }
        try? context.save()
    }

    @MainActor
    static func clearAllData(
        context: ModelContext,
        transactions: [Transaction],
        budgets: [Budget],
        goals: [SavingsGoal],
        settings: UserSettings
    ) {
        transactions.forEach { context.delete($0) }
        budgets.forEach { context.delete($0) }
        goals.forEach { context.delete($0) }
        settings.startingBalance = .zero
        try? context.save()
    }
}
