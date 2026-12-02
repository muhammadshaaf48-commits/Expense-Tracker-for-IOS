import SwiftUI

// MARK: - Transaction Type

enum TransactionType: String, CaseIterable, Codable, Identifiable {
    case expense
    case income

    var id: String { rawValue }

    var displayName: String {
        switch self {
        case .expense: return "Expense"
        case .income: return "Income"
        }
    }

    var signPrefix: String {
        switch self {
        case .expense: return "-"
        case .income: return "+"
        }
    }

    var accentColor: Color {
        switch self {
        case .expense: return SpendWiseTheme.coralExpense
        case .income: return SpendWiseTheme.emeraldSuccess
        }
    }

    var systemImage: String {
        switch self {
        case .expense: return "arrow.up.right.circle.fill"
        case .income: return "arrow.down.left.circle.fill"
        }
    }
}

// MARK: - Transaction Category

enum TransactionCategory: String, CaseIterable, Codable, Identifiable, Hashable {
    // Expense Categories
    case foodAndDining
    case transportation
    case shopping
    case education
    case entertainment
    case healthcare
    case billsAndUtilities
    case travel
    case personalCare
    case otherExpense

    // Income Categories
    case salary
    case freelancing
    case business
    case investments
    case gifts
    case otherIncome

    var id: String { rawValue }

    var type: TransactionType {
        switch self {
        case .foodAndDining, .transportation, .shopping, .education, .entertainment,
             .healthcare, .billsAndUtilities, .travel, .personalCare, .otherExpense:
            return .expense
        case .salary, .freelancing, .business, .investments, .gifts, .otherIncome:
            return .income
        }
    }

    var displayName: String {
        switch self {
        case .foodAndDining: return "Food & Dining"
        case .transportation: return "Transportation"
        case .shopping: return "Shopping"
        case .education: return "Education"
        case .entertainment: return "Entertainment"
        case .healthcare: return "Healthcare"
        case .billsAndUtilities: return "Bills & Utilities"
        case .travel: return "Travel"
        case .personalCare: return "Personal Care"
        case .otherExpense: return "Other"
        case .salary: return "Salary"
        case .freelancing: return "Freelancing"
        case .business: return "Business"
        case .investments: return "Investments"
        case .gifts: return "Gifts"
        case .otherIncome: return "Other"
        }
    }

    var iconName: String {
        switch self {
        case .foodAndDining: return "fork.knife"
        case .transportation: return "car.fill"
        case .shopping: return "bag.fill"
        case .education: return "graduationcap.fill"
        case .entertainment: return "film.fill"
        case .healthcare: return "heart.text.square.fill"
        case .billsAndUtilities: return "bolt.fill"
        case .travel: return "airplane"
        case .personalCare: return "sparkles"
        case .otherExpense: return "ellipsis.circle.fill"
        case .salary: return "banknote.fill"
        case .freelancing: return "laptopcomputer"
        case .business: return "briefcase.fill"
        case .investments: return "chart.line.uptrend.xyaxis"
        case .gifts: return "gift.fill"
        case .otherIncome: return "plus.circle.fill"
        }
    }

    var color: Color {
        switch self {
        case .foodAndDining: return Color(hex: "EA580C")
        case .transportation: return Color(hex: "2563EB")
        case .shopping: return Color(hex: "DB2777")
        case .education: return Color(hex: "7C3AED")
        case .entertainment: return Color(hex: "9333EA")
        case .healthcare: return Color(hex: "EF4444")
        case .billsAndUtilities: return Color(hex: "D97706")
        case .travel: return Color(hex: "0891B2")
        case .personalCare: return Color(hex: "0D9488")
        case .otherExpense: return Color(hex: "64748B")
        case .salary: return Color(hex: "16A34A")
        case .freelancing: return Color(hex: "2563EB")
        case .business: return Color(hex: "14213D")
        case .investments: return Color(hex: "059669")
        case .gifts: return Color(hex: "E11D48")
        case .otherIncome: return Color(hex: "475569")
        }
    }

    static var expenseCategories: [TransactionCategory] {
        allCases.filter { $0.type == .expense }
    }

    static var incomeCategories: [TransactionCategory] {
        allCases.filter { $0.type == .income }
    }

    static func categories(for type: TransactionType) -> [TransactionCategory] {
        switch type {
        case .expense: return expenseCategories
        case .income: return incomeCategories
        }
    }
}

// MARK: - Payment Method

enum PaymentMethod: String, CaseIterable, Codable, Identifiable {
    case cash
    case bankTransfer
    case debitCard
    case creditCard
    case digitalWallet

    var id: String { rawValue }

    var displayName: String {
        switch self {
        case .cash: return "Cash"
        case .bankTransfer: return "Bank Transfer"
        case .debitCard: return "Debit Card"
        case .creditCard: return "Credit Card"
        case .digitalWallet: return "Digital Wallet"
        }
    }

    var iconName: String {
        switch self {
        case .cash: return "banknote"
        case .bankTransfer: return "building.columns.fill"
        case .debitCard: return "creditcard"
        case .creditCard: return "creditcard.fill"
        case .digitalWallet: return "wallet.pass.fill"
        }
    }
}

// MARK: - Currency Option

enum CurrencyOption: String, CaseIterable, Codable, Identifiable {
    case usd = "USD"
    case gbp = "GBP"
    case eur = "EUR"
    case pkr = "PKR"
    case aud = "AUD"
    case cad = "CAD"

    var id: String { rawValue }

    var symbol: String {
        switch self {
        case .usd: return "$"
        case .gbp: return "£"
        case .eur: return "€"
        case .pkr: return "Rs."
        case .aud: return "A$"
        case .cad: return "C$"
        }
    }

    var displayName: String {
        switch self {
        case .usd: return "USD ($)"
        case .gbp: return "GBP (£)"
        case .eur: return "EUR (€)"
        case .pkr: return "PKR (Rs.)"
        case .aud: return "AUD (A$)"
        case .cad: return "CAD (C$)"
        }
    }

    var fullName: String {
        switch self {
        case .usd: return "US Dollar"
        case .gbp: return "British Pound"
        case .eur: return "Euro"
        case .pkr: return "Pakistani Rupee"
        case .aud: return "Australian Dollar"
        case .cad: return "Canadian Dollar"
        }
    }

    var needsSpaceAfterSymbol: Bool {
        self == .pkr
    }
}

// MARK: - App Theme

enum AppTheme: String, CaseIterable, Codable, Identifiable {
    case system
    case light
    case dark

    var id: String { rawValue }

    var displayName: String {
        switch self {
        case .system: return "System"
        case .light: return "Light"
        case .dark: return "Dark"
        }
    }

    var colorScheme: ColorScheme? {
        switch self {
        case .system: return nil
        case .light: return .light
        case .dark: return .dark
        }
    }
}

// MARK: - Transaction Sort Order

enum TransactionSortOrder: String, CaseIterable, Identifiable {
    case newestFirst
    case oldestFirst
    case highestAmount
    case lowestAmount

    var id: String { rawValue }

    var displayName: String {
        switch self {
        case .newestFirst: return "Newest First"
        case .oldestFirst: return "Oldest First"
        case .highestAmount: return "Highest Amount"
        case .lowestAmount: return "Lowest Amount"
        }
    }
}
