import SwiftUI
import SwiftData
import Charts

struct HomeView: View {
    @Environment(\.colorScheme) private var colorScheme
    @Query(sort: \Transaction.date, order: .reverse) private var transactions: [Transaction]
    @Query private var budgets: [Budget]

    @Bindable var settings: UserSettings
    @Binding var selectedMonth: Date
    let onSwitchToTab: (AppTab) -> Void

    @State private var activeFormType: TransactionType?
    @State private var selectedTransaction: Transaction?

    private var availableBalance: Decimal {
        FinancialCalculator.availableBalance(startingBalance: settings.startingBalance, transactions: transactions)
    }

    private var monthlyIncome: Decimal {
        FinancialCalculator.monthlyIncome(transactions: transactions, month: selectedMonth)
    }

    private var monthlyExpenses: Decimal {
        FinancialCalculator.monthlyExpenses(transactions: transactions, month: selectedMonth)
    }

    private var monthlyNetSavings: Decimal {
        FinancialCalculator.monthlyNetSavings(transactions: transactions, month: selectedMonth)
    }

    private var dailySpending: [DailySpendingPoint] {
        FinancialCalculator.dailySpending(transactions: transactions, month: selectedMonth)
    }

    private var hasMonthlyExpenses: Bool {
        monthlyExpenses > 0
    }

    private var recentTransactions: [Transaction] {
        Array(transactions.prefix(5))
    }

    var body: some View {
        NavigationStack {
            ZStack {
                SpendWiseTheme.background(for: colorScheme)
                    .ignoresSafeArea()

                ScrollView {
                    VStack(spacing: SpendWiseTheme.sectionSpacing) {
                        MonthSelectorBar(selectedMonth: $selectedMonth)

                        balanceHeroCard

                        monthlyIncomeExpenseRow

                        quickActionsSection

                        spendingOverviewCard

                        recentTransactionsSection
                    }
                    .padding(.horizontal, SpendWiseTheme.horizontalPadding)
                    .padding(.vertical, 12)
                }
            }
            .navigationTitle(settings.name.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty ? "SpendWise" : "Hi, \(settings.name)")
            .navigationBarTitleDisplayMode(.large)
            .toolbar {
                ToolbarItem(placement: .topBarTrailing) {
                    Button {
                        activeFormType = .expense
                    } label: {
                        Image(systemName: "plus.circle.fill")
                            .font(.title3)
                            .foregroundStyle(SpendWiseTheme.royalBlue)
                    }
                    .accessibilityLabel("Add Transaction")
                }
            }
            .sheet(item: $activeFormType) { type in
                TransactionFormView(
                    settings: settings,
                    initialType: type,
                    transactionToEdit: nil
                )
            }
            .sheet(item: $selectedTransaction) { tx in
                TransactionDetailView(transaction: tx, settings: settings)
            }
        }
    }

    // MARK: - Balance Hero Card

    private var balanceHeroCard: some View {
        VStack(alignment: .leading, spacing: 14) {
            HStack(alignment: .top) {
                VStack(alignment: .leading, spacing: 4) {
                    Text("Total Available Balance")
                        .font(.subheadline.weight(.medium))
                        .foregroundStyle(Color.white.opacity(0.76))

                    Text(CurrencyFormatter.format(availableBalance, currency: settings.currency))
                        .font(.system(size: 34, weight: .bold, design: .rounded).monospacedDigit())
                        .foregroundStyle(.white)
                        .minimumScaleFactor(0.75)
                        .lineLimit(1)
                }

                Spacer()

                Image(systemName: "wallet.pass.fill")
                    .font(.title2)
                    .foregroundStyle(Color.white.opacity(0.85))
                    .padding(10)
                    .background(Circle().fill(Color.white.opacity(0.12)))
            }

            Divider()
                .overlay(Color.white.opacity(0.15))

            HStack {
                VStack(alignment: .leading, spacing: 2) {
                    Text("Starting Balance")
                        .font(.caption)
                        .foregroundStyle(Color.white.opacity(0.65))
                    Text(CurrencyFormatter.format(settings.startingBalance, currency: settings.currency))
                        .font(.subheadline.weight(.semibold).monospacedDigit())
                        .foregroundStyle(.white)
                }

                Spacer()

                VStack(alignment: .trailing, spacing: 2) {
                    Text("\(DateHelpers.shortMonthTitle(for: selectedMonth)) Net Savings")
                        .font(.caption)
                        .foregroundStyle(Color.white.opacity(0.65))
                    Text(CurrencyFormatter.format(monthlyNetSavings, currency: settings.currency, showSign: true))
                        .font(.subheadline.weight(.semibold).monospacedDigit())
                        .foregroundStyle(monthlyNetSavings >= 0 ? Color(hex: "4ADE80") : Color(hex: "FCA5A5"))
                }
            }
        }
        .padding(20)
        .background(
            RoundedRectangle(cornerRadius: 22, style: .continuous)
                .fill(
                    LinearGradient(
                        colors: [SpendWiseTheme.primaryNavy, Color(hex: "1B2E52")],
                        startPoint: .topLeading,
                        endPoint: .bottomTrailing
                    )
                )
                .shadow(color: SpendWiseTheme.primaryNavy.opacity(colorScheme == .dark ? 0.45 : 0.22), radius: 16, x: 0, y: 8)
        )
        .accessibilityElement(children: .combine)
        .accessibilityLabel("Total Available Balance \(CurrencyFormatter.format(availableBalance, currency: settings.currency))")
    }

    // MARK: - Monthly Income & Expense Row

    private var monthlyIncomeExpenseRow: some View {
        HStack(spacing: 12) {
            summaryMetricCard(
                title: "Income",
                subtitle: DateHelpers.shortMonthTitle(for: selectedMonth),
                amount: monthlyIncome,
                color: SpendWiseTheme.emeraldSuccess,
                icon: "arrow.down.left"
            )

            summaryMetricCard(
                title: "Expenses",
                subtitle: DateHelpers.shortMonthTitle(for: selectedMonth),
                amount: monthlyExpenses,
                color: SpendWiseTheme.coralExpense,
                icon: "arrow.up.right"
            )
        }
    }

    private func summaryMetricCard(
        title: String,
        subtitle: String,
        amount: Decimal,
        color: Color,
        icon: String
    ) -> some View {
        VStack(alignment: .leading, spacing: 10) {
            HStack {
                ZStack {
                    Circle()
                        .fill(color.opacity(0.14))
                        .frame(width: 32, height: 32)
                    Image(systemName: icon)
                        .font(.caption.weight(.bold))
                        .foregroundStyle(color)
                }

                Spacer()

                Text(subtitle)
                    .font(.caption2.weight(.semibold))
                    .foregroundStyle(SpendWiseTheme.secondaryText(for: colorScheme))
            }

            VStack(alignment: .leading, spacing: 2) {
                Text(title)
                    .font(.caption.weight(.medium))
                    .foregroundStyle(SpendWiseTheme.secondaryText(for: colorScheme))

                Text(CurrencyFormatter.format(amount, currency: settings.currency))
                    .font(.headline.weight(.bold).monospacedDigit())
                    .foregroundStyle(SpendWiseTheme.primaryText(for: colorScheme))
                    .minimumScaleFactor(0.75)
                    .lineLimit(1)
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .spendWiseCard(padding: 14)
    }

    // MARK: - Quick Actions

    private var quickActionsSection: some View {
        HStack(spacing: 10) {
            quickActionButton(
                title: "Add Expense",
                icon: "minus.circle.fill",
                tint: SpendWiseTheme.coralExpense
            ) {
                activeFormType = .expense
            }

            quickActionButton(
                title: "Add Income",
                icon: "plus.circle.fill",
                tint: SpendWiseTheme.emeraldSuccess
            ) {
                activeFormType = .income
            }

            quickActionButton(
                title: "View Reports",
                icon: "chart.bar.xaxis",
                tint: SpendWiseTheme.royalBlue
            ) {
                onSwitchToTab(.analytics)
            }
        }
    }

    private func quickActionButton(
        title: String,
        icon: String,
        tint: Color,
        action: @escaping () -> Void
    ) -> some View {
        Button(action: action) {
            VStack(spacing: 8) {
                Image(systemName: icon)
                    .font(.title3.weight(.semibold))
                    .foregroundStyle(tint)
                Text(title)
                    .font(.caption.weight(.semibold))
                    .foregroundStyle(SpendWiseTheme.primaryText(for: colorScheme))
                    .lineLimit(1)
                    .minimumScaleFactor(0.85)
            }
            .frame(maxWidth: .infinity)
            .padding(.vertical, 12)
            .background(
                RoundedRectangle(cornerRadius: 14, style: .continuous)
                    .fill(SpendWiseTheme.cardSurface(for: colorScheme))
                    .overlay(
                        RoundedRectangle(cornerRadius: 14, style: .continuous)
                            .stroke(SpendWiseTheme.cardBorder(for: colorScheme), lineWidth: 1)
                    )
            )
        }
        .buttonStyle(.plain)
    }

    // MARK: - Spending Overview Chart

    private var spendingOverviewCard: some View {
        VStack(alignment: .leading, spacing: 12) {
            HStack {
                VStack(alignment: .leading, spacing: 2) {
                    Text("Spending Overview")
                        .font(.headline)
                        .foregroundStyle(SpendWiseTheme.primaryText(for: colorScheme))
                    Text("Daily expenses for \(DateHelpers.monthYearTitle(for: selectedMonth))")
                        .font(.caption)
                        .foregroundStyle(SpendWiseTheme.secondaryText(for: colorScheme))
                }
                Spacer()
                Button("Analytics") {
                    onSwitchToTab(.analytics)
                }
                .font(.caption.weight(.semibold))
                .foregroundStyle(SpendWiseTheme.royalBlue)
            }

            if hasMonthlyExpenses {
                Chart(dailySpending) { point in
                    BarMark(
                        x: .value("Day", point.day),
                        y: .value("Amount", point.doubleAmount)
                    )
                    .foregroundStyle(SpendWiseTheme.royalBlue.gradient)
                    .cornerRadius(4)
                }
                .chartXAxis {
                    AxisMarks(values: [1, 8, 15, 22, dailySpending.count]) { value in
                        AxisValueLabel {
                            if let day = value.as(Int.self) {
                                Text("\(day)")
                                    .font(.caption2)
                            }
                        }
                    }
                }
                .chartYAxis {
                    AxisMarks(position: .leading) { value in
                        AxisGridLine(stroke: StrokeStyle(lineWidth: 0.5, dash: [3]))
                        AxisValueLabel {
                            if let amount = value.as(Double.self) {
                                Text(CurrencyFormatter.format(Decimal(amount), currency: settings.currency, compact: true))
                                    .font(.caption2)
                            }
                        }
                    }
                }
                .frame(height: 165)
            } else {
                VStack(spacing: 8) {
                    Image(systemName: "chart.bar.doc.horizontal")
                        .font(.title2)
                        .foregroundStyle(SpendWiseTheme.secondaryText(for: colorScheme))
                    Text("No expenses recorded in \(DateHelpers.monthYearTitle(for: selectedMonth))")
                        .font(.subheadline.weight(.medium))
                        .foregroundStyle(SpendWiseTheme.secondaryText(for: colorScheme))
                        .multilineTextAlignment(.center)
                }
                .frame(maxWidth: .infinity)
                .frame(height: 120)
            }
        }
        .spendWiseCard()
    }

    // MARK: - Recent Transactions

    private var recentTransactionsSection: some View {
        VStack(alignment: .leading, spacing: 12) {
            HStack {
                Text("Recent Transactions")
                    .font(.headline)
                    .foregroundStyle(SpendWiseTheme.primaryText(for: colorScheme))
                Spacer()
                if !transactions.isEmpty {
                    Button("See All") {
                        onSwitchToTab(.transactions)
                    }
                    .font(.subheadline.weight(.medium))
                    .foregroundStyle(SpendWiseTheme.royalBlue)
                }
            }

            if recentTransactions.isEmpty {
                VStack(spacing: 12) {
                    Image(systemName: "tray")
                        .font(.system(size: 32))
                        .foregroundStyle(SpendWiseTheme.secondaryText(for: colorScheme))

                    Text("No Transactions Yet")
                        .font(.subheadline.weight(.semibold))
                        .foregroundStyle(SpendWiseTheme.primaryText(for: colorScheme))

                    Text("Tap Add Expense or Add Income above to record your first transaction.")
                        .font(.caption)
                        .foregroundStyle(SpendWiseTheme.secondaryText(for: colorScheme))
                        .multilineTextAlignment(.center)
                }
                .frame(maxWidth: .infinity)
                .padding(.vertical, 24)
            } else {
                VStack(spacing: 8) {
                    ForEach(recentTransactions) { tx in
                        Button {
                            selectedTransaction = tx
                        } label: {
                            TransactionRowView(transaction: tx, currency: settings.currency)
                        }
                        .buttonStyle(.plain)

                        if tx.id != recentTransactions.last?.id {
                            Divider()
                        }
                    }
                }
            }
        }
        .spendWiseCard()
    }
}
