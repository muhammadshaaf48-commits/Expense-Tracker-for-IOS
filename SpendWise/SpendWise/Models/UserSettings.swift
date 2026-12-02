import Foundation
import SwiftData

@Model
final class UserSettings {
    var id: UUID
    var name: String
    var currencyCode: String
    var themeRaw: String
    var startingBalance: Decimal
    var hasCompletedOnboarding: Bool
    var notificationsEnabled: Bool
    var dailyReminderEnabled: Bool
    var dailyReminderHour: Int
    var dailyReminderMinute: Int
    var budgetAlertsEnabled: Bool
    var goalRemindersEnabled: Bool

    init(
        id: UUID = UUID(),
        name: String = "",
        currency: CurrencyOption = .usd,
        theme: AppTheme = .system,
        startingBalance: Decimal = 0,
        hasCompletedOnboarding: Bool = false,
        notificationsEnabled: Bool = false,
        dailyReminderEnabled: Bool = false,
        dailyReminderHour: Int = 20,
        dailyReminderMinute: Int = 0,
        budgetAlertsEnabled: Bool = true,
        goalRemindersEnabled: Bool = false
    ) {
        self.id = id
        self.name = name
        self.currencyCode = currency.rawValue
        self.themeRaw = theme.rawValue
        self.startingBalance = startingBalance
        self.hasCompletedOnboarding = hasCompletedOnboarding
        self.notificationsEnabled = notificationsEnabled
        self.dailyReminderEnabled = dailyReminderEnabled
        self.dailyReminderHour = dailyReminderHour
        self.dailyReminderMinute = dailyReminderMinute
        self.budgetAlertsEnabled = budgetAlertsEnabled
        self.goalRemindersEnabled = goalRemindersEnabled
    }

    var currency: CurrencyOption {
        get { CurrencyOption(rawValue: currencyCode) ?? .usd }
        set { currencyCode = newValue.rawValue }
    }

    var theme: AppTheme {
        get { AppTheme(rawValue: themeRaw) ?? .system }
        set { themeRaw = newValue.rawValue }
    }

    var displayNameOrDefault: String {
        let trimmed = name.trimmingCharacters(in: .whitespacesAndNewlines)
        return trimmed.isEmpty ? "SpendWise User" : trimmed
    }

    var initials: String {
        let parts = displayNameOrDefault.split(separator: " ")
        let first = parts.first?.first.map(String.init) ?? "S"
        let second = parts.dropFirst().first?.first.map(String.init) ?? ""
        return (first + second).uppercased()
    }
}
