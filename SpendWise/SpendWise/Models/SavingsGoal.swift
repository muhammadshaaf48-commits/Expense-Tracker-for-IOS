import Foundation
import SwiftData

@Model
final class SavingsGoal {
    var id: UUID
    var goalTitle: String
    var targetAmount: Decimal
    var currentAmount: Decimal
    var targetDate: Date
    var createdAt: Date

    init(
        id: UUID = UUID(),
        goalTitle: String,
        targetAmount: Decimal,
        currentAmount: Decimal = 0,
        targetDate: Date = Calendar.current.date(byAdding: .month, value: 6, to: Date()) ?? Date(),
        createdAt: Date = Date()
    ) {
        self.id = id
        self.goalTitle = goalTitle
        self.targetAmount = max(targetAmount, 0)
        self.currentAmount = max(currentAmount, 0)
        self.targetDate = targetDate
        self.createdAt = createdAt
    }

    var progressPercentage: Double {
        FinancialCalculator.savingsProgress(currentAmount: currentAmount, targetAmount: targetAmount)
    }

    var remainingAmount: Decimal {
        max(targetAmount - currentAmount, 0)
    }

    var isCompleted: Bool {
        targetAmount > 0 && currentAmount >= targetAmount
    }
}
