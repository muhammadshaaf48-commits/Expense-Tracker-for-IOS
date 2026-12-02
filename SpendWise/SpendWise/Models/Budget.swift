import Foundation
import SwiftData

@Model
final class Budget {
    var id: UUID
    /// nil represents the Overall Monthly Budget; non-nil represents a category-specific budget.
    var categoryRaw: String?
    var budgetAmount: Decimal
    /// Stored as "yyyy-MM" for unambiguous monthly scoping.
    var monthIdentifier: String
    var createdAt: Date

    init(
        id: UUID = UUID(),
        category: TransactionCategory? = nil,
        budgetAmount: Decimal,
        month: Date,
        createdAt: Date = Date()
    ) {
        self.id = id
        self.categoryRaw = category?.rawValue
        self.budgetAmount = max(budgetAmount, 0)
        self.monthIdentifier = DateHelpers.monthIdentifier(for: month)
        self.createdAt = createdAt
    }

    var category: TransactionCategory? {
        get {
            guard let raw = categoryRaw else { return nil }
            return TransactionCategory(rawValue: raw)
        }
        set {
            categoryRaw = newValue?.rawValue
        }
    }

    var isOverallBudget: Bool {
        categoryRaw == nil
    }

    var displayTitle: String {
        category?.displayName ?? "Overall Monthly Budget"
    }

    var monthDate: Date {
        DateHelpers.date(fromMonthIdentifier: monthIdentifier) ?? Date()
    }
}
