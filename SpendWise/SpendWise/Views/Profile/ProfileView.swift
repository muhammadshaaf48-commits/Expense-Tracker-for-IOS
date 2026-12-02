import SwiftUI
import SwiftData

struct ProfileView: View {
    @Environment(\.modelContext) private var modelContext
    @Environment(\.colorScheme) private var colorScheme

    @Query private var transactions: [Transaction]
    @Query private var budgets: [Budget]
    @Query private var goals: [SavingsGoal]

    @Bindable var settings: UserSettings
    @Binding var selectedMonth: Date

    @StateObject private var notificationManager = NotificationManager.shared

    @State private var nameInput: String = ""
    @State private var startingBalanceInput: String = ""
    @State private var dailyReminderTime: Date = Date()

    @State private var showExportSheet = false
    @State private var showAboutSheet = false
    @State private var showLoadDemoConfirmation = false
    @State private var showClearDataConfirmation = false
    @State private var statusBannerMessage: String?
    @State private var showNotificationDeniedAlert = false

    private var appVersionString: String {
        let version = Bundle.main.infoDictionary?["CFBundleShortVersionString"] as? String ?? "1.0.0"
        let build = Bundle.main.infoDictionary?["CFBundleVersion"] as? String ?? "1"
        return "\(version) (\(build))"
    }

    var body: some View {
        NavigationStack {
            Form {
                profileHeaderSection

                financialPreferencesSection

                appearanceSection

                notificationsSection

                exportAndDataSection

                aboutSection
            }
            .navigationTitle("Profile & Settings")
            .onAppear {
                nameInput = settings.name
                startingBalanceInput = CurrencyFormatter.editableString(from: settings.startingBalance)
                var components = DateComponents()
                components.hour = settings.dailyReminderHour
                components.minute = settings.dailyReminderMinute
                dailyReminderTime = Calendar.current.date(from: components) ?? Date()
            }
            .sheet(isPresented: $showExportSheet) {
                ExportReportView(
                    transactions: transactions,
                    budgets: budgets,
                    goals: goals,
                    settings: settings,
                    selectedMonth: selectedMonth
                )
            }
            .sheet(isPresented: $showAboutSheet) {
                AboutView(appVersion: appVersionString)
            }
            .confirmationDialog(
                "Load Demo Data?",
                isPresented: $showLoadDemoConfirmation,
                titleVisibility: .visible
            ) {
                Button("Load Sample Records") {
                    DemoDataService.loadDemoData(into: modelContext, settings: settings)
                    startingBalanceInput = CurrencyFormatter.editableString(from: settings.startingBalance)
                    statusBannerMessage = "Demo sample records added."
                }
                Button("Cancel", role: .cancel) {}
            } message: {
                Text("This adds clearly labeled sample transactions, budgets, and savings goals for presentation purposes.")
            }
            .confirmationDialog(
                "Clear All Financial Data?",
                isPresented: $showClearDataConfirmation,
                titleVisibility: .visible
            ) {
                Button("Delete Everything", role: .destructive) {
                    DemoDataService.clearAllData(
                        context: modelContext,
                        transactions: transactions,
                        budgets: budgets,
                        goals: goals,
                        settings: settings
                    )
                    startingBalanceInput = "0"
                    statusBannerMessage = "All transactions, budgets, and savings goals were cleared."
                }
                Button("Cancel", role: .cancel) {}
            } message: {
                Text("This permanently deletes all transactions, budgets, savings goals, and resets your starting balance to 0. This action cannot be undone.")
            }
            .alert("Notifications Disabled in iOS Settings", isPresented: $showNotificationDeniedAlert) {
                Button("OK", role: .cancel) {}
            } message: {
                Text("To receive budget alerts and reminders, enable notifications for SpendWise in iOS Settings.")
            }
            .overlay(alignment: .bottom) {
                if let message = statusBannerMessage {
                    Text(message)
                        .font(.subheadline.weight(.medium))
                        .foregroundStyle(.white)
                        .padding(.horizontal, 16)
                        .padding(.vertical, 10)
                        .background(Capsule().fill(SpendWiseTheme.primaryNavy))
                        .padding(.bottom, 16)
                        .transition(.move(edge: .bottom).combined(with: .opacity))
                        .task {
                            try? await Task.sleep(nanoseconds: 2_600_000_000)
                            withAnimation { statusBannerMessage = nil }
                        }
                }
            }
        }
    }

    // MARK: - Profile Header

    private var profileHeaderSection: some View {
        Section {
            HStack(spacing: 14) {
                ZStack {
                    Circle()
                        .fill(
                            LinearGradient(
                                colors: [SpendWiseTheme.primaryNavy, SpendWiseTheme.royalBlue],
                                startPoint: .topLeading,
                                endPoint: .bottomTrailing
                            )
                        )
                        .frame(width: 58, height: 58)

                    Text(settings.initials)
                        .font(.title3.weight(.bold))
                        .foregroundStyle(.white)
                }
                .accessibilityHidden(true)

                VStack(alignment: .leading, spacing: 4) {
                    Text(settings.displayNameOrDefault)
                        .font(.headline)
                    Text("Local Ledger • \(transactions.count) Transaction\(transactions.count == 1 ? "" : "s")")
                        .font(.caption)
                        .foregroundStyle(.secondary)
                }
            }
            .padding(.vertical, 4)

            HStack {
                Text("Name")
                Spacer()
                TextField("Your Name", text: $nameInput)
                    .multilineTextAlignment(.trailing)
                    .textContentType(.name)
                    .onChange(of: nameInput) { _, newValue in
                        settings.name = newValue
                        try? modelContext.save()
                    }
            }
        } header: {
            Text("Profile")
        }
    }

    // MARK: - Financial Preferences

    private var financialPreferencesSection: some View {
        Section {
            Picker("Preferred Currency", selection: Binding(
                get: { settings.currency },
                set: { newCurrency in
                    settings.currency = newCurrency
                    try? modelContext.save()
                }
            )) {
                ForEach(CurrencyOption.allCases) { option in
                    Text("\(option.displayName) — \(option.fullName)").tag(option)
                }
            }

            HStack {
                Text("Starting Balance")
                Spacer()
                Text(settings.currency.symbol)
                    .foregroundStyle(.secondary)
                TextField("0.00", text: $startingBalanceInput)
                    .keyboardType(.decimalPad)
                    .multilineTextAlignment(.trailing)
                    .monospacedDigit()
                    .onChange(of: startingBalanceInput) { _, newValue in
                        if let parsed = CurrencyFormatter.parseDecimal(newValue), parsed >= 0 {
                            settings.startingBalance = parsed
                            try? modelContext.save()
                        } else if newValue.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty {
                            settings.startingBalance = .zero
                            try? modelContext.save()
                        }
                    }
            }
        } header: {
            Text("Currency & Balance")
        } footer: {
            Text("Changing currency updates display formatting only without foreign exchange conversion. Available balance equals Starting Balance + Total Income − Total Expenses.")
        }
    }

    // MARK: - Appearance

    private var appearanceSection: some View {
        Section("Appearance") {
            Picker("Theme", selection: Binding(
                get: { settings.theme },
                set: { newTheme in
                    settings.theme = newTheme
                    try? modelContext.save()
                }
            )) {
                ForEach(AppTheme.allCases) { mode in
                    Text(mode.displayName).tag(mode)
                }
            }
            .pickerStyle(.segmented)
        }
    }

    // MARK: - Notifications

    private var notificationsSection: some View {
        Section {
            Toggle("Enable Notifications", isOn: Binding(
                get: { settings.notificationsEnabled },
                set: { enabled in
                    Task {
                        if enabled {
                            let granted = await notificationManager.requestAuthorization()
                            if granted {
                                settings.notificationsEnabled = true
                                try? modelContext.save()
                                await syncAllNotifications()
                            } else {
                                settings.notificationsEnabled = false
                                try? modelContext.save()
                                showNotificationDeniedAlert = true
                            }
                        } else {
                            settings.notificationsEnabled = false
                            try? modelContext.save()
                            notificationManager.removeAllScheduledNotifications()
                        }
                    }
                }
            ))
            .tint(SpendWiseTheme.royalBlue)

            if settings.notificationsEnabled {
                Toggle("Daily Expense Reminder", isOn: Binding(
                    get: { settings.dailyReminderEnabled },
                    set: { enabled in
                        settings.dailyReminderEnabled = enabled
                        try? modelContext.save()
                        Task { await syncAllNotifications() }
                    }
                ))
                .tint(SpendWiseTheme.royalBlue)

                if settings.dailyReminderEnabled {
                    DatePicker(
                        "Reminder Time",
                        selection: $dailyReminderTime,
                        displayedComponents: .hourAndMinute
                    )
                    .onChange(of: dailyReminderTime) { _, newDate in
                        let comps = Calendar.current.dateComponents([.hour, .minute], from: newDate)
                        settings.dailyReminderHour = comps.hour ?? 20
                        settings.dailyReminderMinute = comps.minute ?? 0
                        try? modelContext.save()
                        Task { await syncAllNotifications() }
                    }
                }

                Toggle("Budget Warning & Exceeded Alerts", isOn: Binding(
                    get: { settings.budgetAlertsEnabled },
                    set: { enabled in
                        settings.budgetAlertsEnabled = enabled
                        try? modelContext.save()
                    }
                ))
                .tint(SpendWiseTheme.royalBlue)

                Toggle("Weekly Savings Goal Reminder", isOn: Binding(
                    get: { settings.goalRemindersEnabled },
                    set: { enabled in
                        settings.goalRemindersEnabled = enabled
                        try? modelContext.save()
                        Task { await syncAllNotifications() }
                    }
                ))
                .tint(SpendWiseTheme.royalBlue)
            }
        } header: {
            Text("Notifications")
        } footer: {
            Text("Permissions are only requested when you turn notifications on.")
        }
    }

    // MARK: - Export & Data Management

    private var exportAndDataSection: some View {
        Section("Reports & Data Management") {
            Button {
                showExportSheet = true
            } label: {
                Label("Export Financial Report (CSV / PDF)", systemImage: "square.and.arrow.up")
            }

            Button {
                showLoadDemoConfirmation = true
            } label: {
                Label("Load Demo Data (Sample Records)", systemImage: "tray.and.arrow.down")
            }

            Button(role: .destructive) {
                showClearDataConfirmation = true
            } label: {
                Label("Clear All Data", systemImage: "trash")
            }
        }
    }

    // MARK: - About

    private var aboutSection: some View {
        Section("Application") {
            Button {
                showAboutSheet = true
            } label: {
                HStack {
                    Label("About SpendWise", systemImage: "info.circle")
                    Spacer()
                    Image(systemName: "chevron.right")
                        .font(.caption)
                        .foregroundStyle(.secondary)
                }
            }
            .foregroundStyle(SpendWiseTheme.primaryText(for: colorScheme))

            LabeledContent("Version", value: appVersionString)
        }
    }

    private func syncAllNotifications() async {
        await notificationManager.syncDailyReminder(
            enabled: settings.notificationsEnabled && settings.dailyReminderEnabled,
            hour: settings.dailyReminderHour,
            minute: settings.dailyReminderMinute
        )
        let activeGoalsCount = goals.filter { !$0.isCompleted }.count
        await notificationManager.syncSavingsGoalReminder(
            enabled: settings.notificationsEnabled && settings.goalRemindersEnabled,
            activeGoalsCount: activeGoalsCount
        )
    }
}
