import Combine
import Foundation
import UserNotifications

@MainActor
final class NotificationManager: ObservableObject {
    static let shared = NotificationManager()

    @Published private(set) var authorizationStatus: UNAuthorizationStatus = .notDetermined

    private enum Identifiers {
        static let dailyReminder = "com.spendwise.dailyReminder"
        static let goalReminder = "com.spendwise.goalReminder"
        static func budgetPrefix(_ id: UUID) -> String { "com.spendwise.budget.\(id.uuidString)" }
    }

    private init() {
        Task { await refreshAuthorizationStatus() }
    }

    func refreshAuthorizationStatus() async {
        let settings = await UNUserNotificationCenter.current().notificationSettings()
        authorizationStatus = settings.authorizationStatus
    }

    func requestAuthorization() async -> Bool {
        do {
            let granted = try await UNUserNotificationCenter.current().requestAuthorization(options: [.alert, .sound, .badge])
            await refreshAuthorizationStatus()
            return granted
        } catch {
            await refreshAuthorizationStatus()
            return false
        }
    }

    func syncDailyReminder(enabled: Bool, hour: Int, minute: Int) async {
        let center = UNUserNotificationCenter.current()
        center.removePendingNotificationRequests(withIdentifiers: [Identifiers.dailyReminder])

        guard enabled else { return }
        await refreshAuthorizationStatus()
        guard authorizationStatus == .authorized || authorizationStatus == .provisional else { return }

        let content = UNMutableNotificationContent()
        content.title = "Log Today's Expenses"
        content.body = "Take a moment to record your daily spending in SpendWise."
        content.sound = .default

        var dateComponents = DateComponents()
        dateComponents.hour = hour
        dateComponents.minute = minute

        let trigger = UNCalendarNotificationTrigger(dateMatching: dateComponents, repeats: true)
        let request = UNNotificationRequest(
            identifier: Identifiers.dailyReminder,
            content: content,
            trigger: trigger
        )
        try? await center.add(request)
    }

    func syncSavingsGoalReminder(enabled: Bool, activeGoalsCount: Int) async {
        let center = UNUserNotificationCenter.current()
        center.removePendingNotificationRequests(withIdentifiers: [Identifiers.goalReminder])

        guard enabled, activeGoalsCount > 0 else { return }
        await refreshAuthorizationStatus()
        guard authorizationStatus == .authorized || authorizationStatus == .provisional else { return }

        let content = UNMutableNotificationContent()
        content.title = "Savings Goal Check-In"
        content.body = "You have \(activeGoalsCount) active savings goal\(activeGoalsCount == 1 ? "" : "s"). Keep your momentum going!"
        content.sound = .default

        var components = DateComponents()
        components.weekday = 1 // Sunday
        components.hour = 10
        components.minute = 0

        let trigger = UNCalendarNotificationTrigger(dateMatching: components, repeats: true)
        let request = UNNotificationRequest(
            identifier: Identifiers.goalReminder,
            content: content,
            trigger: trigger
        )
        try? await center.add(request)
    }

    func evaluateBudgetAlerts(
        budgets: [Budget],
        transactions: [Transaction],
        settings: UserSettings
    ) async {
        guard settings.notificationsEnabled, settings.budgetAlertsEnabled else { return }
        await refreshAuthorizationStatus()
        guard authorizationStatus == .authorized || authorizationStatus == .provisional else { return }

        let currentMonthId = DateHelpers.monthIdentifier(for: Date())
        let currentBudgets = budgets.filter { $0.monthIdentifier == currentMonthId }

        let center = UNUserNotificationCenter.current()

        for budget in currentBudgets {
            let status = FinancialCalculator.evaluateBudget(budget, transactions: transactions)
            let identifier = Identifiers.budgetPrefix(budget.id)

            if status.isExceeded {
                let content = UNMutableNotificationContent()
                content.title = "Budget Exceeded: \(budget.displayTitle)"
                let overAmount = CurrencyFormatter.format(abs(status.remaining), currency: settings.currency)
                content.body = "You have exceeded your \(budget.displayTitle) budget by \(overAmount)."
                content.sound = .default

                let trigger = UNTimeIntervalNotificationTrigger(timeInterval: 1, repeats: false)
                let request = UNNotificationRequest(identifier: "\(identifier).exceeded", content: content, trigger: trigger)
                try? await center.add(request)
            } else if status.isApproachingLimit {
                let content = UNMutableNotificationContent()
                content.title = "Approaching Budget Limit"
                content.body = "You've used \(Int(status.utilizationPercentage.rounded()))% of your \(budget.displayTitle) budget."
                content.sound = .default

                let trigger = UNTimeIntervalNotificationTrigger(timeInterval: 1, repeats: false)
                let request = UNNotificationRequest(identifier: "\(identifier).warning", content: content, trigger: trigger)
                try? await center.add(request)
            }
        }
    }

    func removeAllScheduledNotifications() {
        UNUserNotificationCenter.current().removeAllPendingNotificationRequests()
    }
}
