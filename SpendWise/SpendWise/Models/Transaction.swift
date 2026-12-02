import Foundation
import SwiftData

@Model
final class Transaction {
    var id: UUID
    var title: String
    var amount: Decimal
    var typeRaw: String
    var categoryRaw: String
    var date: Date
    var paymentMethodRaw: String
    var note: String
    var createdAt: Date
    var updatedAt: Date

    init(
        id: UUID = UUID(),
        title: String,
        amount: Decimal,
        type: TransactionType,
        category: TransactionCategory,
        date: Date = Date(),
        paymentMethod: PaymentMethod = .debitCard,
        note: String = "",
        createdAt: Date = Date(),
        updatedAt: Date = Date()
    ) {
        self.id = id
        self.title = title
        self.amount = max(amount, 0)
        self.typeRaw = type.rawValue
        self.categoryRaw = category.rawValue
        self.date = date
        self.paymentMethodRaw = paymentMethod.rawValue
        self.note = note
        self.createdAt = createdAt
        self.updatedAt = updatedAt
    }

    var type: TransactionType {
        get { TransactionType(rawValue: typeRaw) ?? .expense }
        set { typeRaw = newValue.rawValue }
    }

    var category: TransactionCategory {
        get { TransactionCategory(rawValue: categoryRaw) ?? (type == .income ? .otherIncome : .otherExpense) }
        set { categoryRaw = newValue.rawValue }
    }

    var paymentMethod: PaymentMethod {
        get { PaymentMethod(rawValue: paymentMethodRaw) ?? .debitCard }
        set { paymentMethodRaw = newValue.rawValue }
    }
}
