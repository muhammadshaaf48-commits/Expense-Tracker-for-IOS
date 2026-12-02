import SwiftUI
import SwiftData
import Charts

struct AnalyticsView: View {
    @Environment(\.colorScheme) private var colorScheme
    @Query(sort: \Transaction.date, order: .reverse) private var transactions: [Transaction]
    @Query private var budgets: [Budget]

    @Bindable var settings: UserSettings
    @Binding var selectedMonth: Date

    private var monthTransactions: [Transaction] {
        FinancialCalculator.transactions(inMonth: selectedMonth, from: transactions)
    }

    private var monthlyIncome: Decimal {
        FinancialCalculator.monthlyIncome(transactions: transactions, month: selectedMonth)
    }

    private var monthlyExpenses: Decimal {
        FinancialCalculator.monthlyExpenses(transactions: transactions, month: selectedMonth)
    }

    private var averageDailySpending: Decimal {
        FinancialCalculator.averageDailySpending(transactions: transactions, month: selectedMonth)
    }

    private var breakdown: [CategorySpending] {
        FinancialCalculator.expenseBreakdown(transactions: transactions, month: selectedMonth)
    }

    private var trendData: [MonthlyCashFlow] {
        FinancialCalculator.monthlyTrend(transactions: transactions, endingMonth: selectedMonth, monthsCount: 6)
    }

    private var hasAnyTrendData: Bool {
        trendData.contains { $0.income > 0 || $0.expense > 0 }
    }

    private var highestCategory: CategorySpending? {
        breakdown.first
    }

    private var monthOverMonthChange: Double? {
        FinancialCalculator.monthOverMonthExpenseChange(transactions: transactions, currentMonth: selectedMonth)
    }

    private var overallMonthlyBudgetStatus: BudgetStatus? {
        let monthId = DateHelpers.monthIdentifier(for: selectedMonth)
        guard let overall = budgets.first(where: { $0.monthIdentifier == monthId && $0.isOverallBudget }) else {
            return nil
        }
        return FinancialCalculator.evaluateBudget(overall, transactions: transactions)
    }

    var body: some View {
        NavigationStack {
            ZStack {
                SpendWiseTheme.background(for: colorScheme)
                    .ignoresSafeArea()

                ScrollView {
                    VStack(spacing: SpendWiseTheme.sectionSpacing) {
                        MonthSelectorBar(selectedMonth: $selectedMonth)

                        if transactions.isEmpty {
                            emptyStateView(
                                title: "No Financial Data Yet",
                                message: "Record transactions to unlock real-time spending breakdowns, monthly trends, and budget insights."
                            )
                        } else {
                            financialStatisticsGrid

                            expenseBreakdownCard

                            monthlyTrendCard

                            incomeVsExpenseCard

                            insightsCard
                        }
                    }
                    .padding(.horizontal, SpendWiseTheme.horizontalPadding)
                    .padding(.vertical, 12)
                }
            }
            .navigationTitle("Analytics")
        }
    }

    // MARK: - D. Financial Statistics Grid

    private var financialStatisticsGrid: some View {
        VStack(alignment: .leading, spacing: 12) {
            Text("Financial Statistics • \(DateHelpers.shortMonthTitle(for: selectedMonth))")
                .font(.headline)
                .foregroundStyle(SpendWiseTheme.primaryText(for: colorScheme))

            LazyVGrid(columns: [GridItem(.flexible(), spacing: 12), GridItem(.flexible(), spacing: 12)], spacing: 12) {
                statTile(
                    title: "Total Income",
                    value: CurrencyFormatter.format(monthlyIncome, currency: settings.currency),
                    color: SpendWiseTheme.emeraldSuccess,
                    icon: "arrow.down.left.circle.fill"
                )
                statTile(
                    title: "Total Expenses",
                    value: CurrencyFormatter.format(monthlyExpenses, currency: settings.currency),
                    color: SpendWiseTheme.coralExpense,
                    icon: "arrow.up.right.circle.fill"
                )
                statTile(
                    title: "Avg. Daily Spend",
                    value: CurrencyFormatter.format(averageDailySpending, currency: settings.currency),
                    color: SpendWiseTheme.royalBlue,
                    icon: "calendar.day.timeline.leading"
                )
                statTile(
                    title: "Transactions",
                    value: "\(monthTransactions.count)",
                    color: SpendWiseTheme.primaryNavy,
                    icon: "number.circle.fill"
                )
            }

            HStack(spacing: 12) {
                if let top = highestCategory {
                    CategoryIconView(category: top.category, size: 38)
                    VStack(alignment: .leading, spacing: 2) {
                        Text("Highest Spending Category")
                            .font(.caption)
                            .foregroundStyle(SpendWiseTheme.secondaryText(for: colorScheme))
                        Text("\(top.category.displayName) • \(CurrencyFormatter.format(top.amount, currency: settings.currency))")
                            .font(.subheadline.weight(.semibold))
                            .foregroundStyle(SpendWiseTheme.primaryText(for: colorScheme))
                    }
                } else {
                    Image(systemName: "tag.slash")
                        .foregroundStyle(SpendWiseTheme.secondaryText(for: colorScheme))
                    Text("No expenses recorded for \(DateHelpers.monthYearTitle(for: selectedMonth))")
                        .font(.subheadline)
                        .foregroundStyle(SpendWiseTheme.secondaryText(for: colorScheme))
                }
                Spacer()
            }
            .padding(12)
            .background(
                RoundedRectangle(cornerRadius: 12, style: .continuous)
                    .fill(SpendWiseTheme.secondarySurface(for: colorScheme))
            )
        }
        .spendWiseCard()
    }

    private func statTile(title: String, value: String, color: Color, icon: String) -> some View {
        VStack(alignment: .leading, spacing: 6) {
            HStack {
                Image(systemName: icon)
                    .font(.subheadline)
                    .foregroundStyle(color)
                Spacer()
            }
            Text(title)
                .font(.caption)
                .foregroundStyle(SpendWiseTheme.secondaryText(for: colorScheme))
            Text(value)
                .font(.headline.weight(.bold).monospacedDigit())
                .foregroundStyle(SpendWiseTheme.primaryText(for: colorScheme))
                .minimumScaleFactor(0.75)
                .lineLimit(1)
        }
        .padding(12)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(
            RoundedRectangle(cornerRadius: 12, style: .continuous)
                .fill(SpendWiseTheme.secondarySurface(for: colorScheme))
        )
    }

    // MARK: - A. Expense Breakdown (Donut Chart)

    private var expenseBreakdownCard: some View {
        VStack(alignment: .leading, spacing: 14) {
            Text("Expense Breakdown")
                .font(.headline)
                .foregroundStyle(SpendWiseTheme.primaryText(for: colorScheme))

            if breakdown.isEmpty {
                chartEmptyPlaceholder("No expenses recorded in \(DateHelpers.monthYearTitle(for: selectedMonth)).")
            } else {
                Chart(breakdown) { item in
                    SectorMark(
                        angle: .value("Amount", item.doubleAmount),
                        innerRadius: .ratio(0.58),
                        angularInset: 1.5
                    )
                    .cornerRadius(4)
                    .foregroundStyle(item.category.color)
                }
                .chartBackground { proxy in
                    GeometryReader { geo in
                        if let plotFrame = proxy.plotFrame {
                            let frame = geo[plotFrame]
                            VStack(spacing: 2) {
                                Text("Total Spent")
                                    .font(.caption2)
                                    .foregroundStyle(SpendWiseTheme.secondaryText(for: colorScheme))
                                Text(CurrencyFormatter.format(monthlyExpenses, currency: settings.currency, compact: true))
                                    .font(.subheadline.weight(.bold).monospacedDigit())
                                    .foregroundStyle(SpendWiseTheme.primaryText(for: colorScheme))
                            }
                            .position(x: frame.midX, y: frame.midY)
                        }
                    }
                }
                .frame(height: 210)

                VStack(spacing: 10) {
                    ForEach(breakdown) { item in
                        HStack(spacing: 10) {
                            Circle()
                                .fill(item.category.color)
                                .frame(width: 10, height: 10)

                            Text(item.category.displayName)
                                .font(.subheadline)
                                .foregroundStyle(SpendWiseTheme.primaryText(for: colorScheme))

                            Spacer()

                            Text(String(format: "%.1f%%", item.percentage))
                                .font(.caption.weight(.semibold).monospacedDigit())
                                .foregroundStyle(SpendWiseTheme.secondaryText(for: colorScheme))

                            Text(CurrencyFormatter.format(item.amount, currency: settings.currency))
                                .font(.subheadline.weight(.semibold).monospacedDigit())
                                .foregroundStyle(SpendWiseTheme.primaryText(for: colorScheme))
                        }
                    }
                }
            }
        }
        .spendWiseCard()
    }

    // MARK: - B. Monthly Spending Trend (Line Chart)

    private var monthlyTrendCard: some View {
        VStack(alignment: .leading, spacing: 12) {
            VStack(alignment: .leading, spacing: 2) {
                Text("Monthly Spending Trend")
                    .font(.headline)
                    .foregroundStyle(SpendWiseTheme.primaryText(for: colorScheme))
                Text("6-month expense trajectory ending \(DateHelpers.shortMonthTitle(for: selectedMonth))")
                    .font(.caption)
                    .foregroundStyle(SpendWiseTheme.secondaryText(for: colorScheme))
            }

            if !hasAnyTrendData {
                chartEmptyPlaceholder("Add expenses across months to compare spending trends.")
            } else {
                Chart(trendData) { point in
                    AreaMark(
                        x: .value("Month", point.monthLabel),
                        y: .value("Expenses", point.expenseDouble)
                    )
                    .foregroundStyle(
                        LinearGradient(
                            colors: [SpendWiseTheme.royalBlue.opacity(0.28), SpendWiseTheme.royalBlue.opacity(0.02)],
                            startPoint: .top,
                            endPoint: .bottom
                        )
                    )
                    .interpolationMethod(.catmullRom)

                    LineMark(
                        x: .value("Month", point.monthLabel),
                        y: .value("Expenses", point.expenseDouble)
                    )
                    .foregroundStyle(SpendWiseTheme.royalBlue)
                    .lineStyle(StrokeStyle(lineWidth: 2.5))
                    .interpolationMethod(.catmullRom)

                    PointMark(
                        x: .value("Month", point.monthLabel),
                        y: .value("Expenses", point.expenseDouble)
                    )
                    .foregroundStyle(SpendWiseTheme.royalBlue)
                }
                .chartYAxis {
                    AxisMarks(position: .leading) { value in
                        AxisGridLine(stroke: StrokeStyle(lineWidth: 0.5, dash: [3]))
                        AxisValueLabel {
                            if let amt = value.as(Double.self) {
                                Text(CurrencyFormatter.format(Decimal(amt), currency: settings.currency, compact: true))
                                    .font(.caption2)
                            }
                        }
                    }
                }
                .frame(height: 190)
            }
        }
        .spendWiseCard()
    }

    // MARK: - C. Income vs Expense (Grouped Bar Chart)

    private var incomeVsExpenseCard: some View {
        VStack(alignment: .leading, spacing: 12) {
            VStack(alignment: .leading, spacing: 2) {
                Text("Income vs. Expenses")
                    .font(.headline)
                    .foregroundStyle(SpendWiseTheme.primaryText(for: colorScheme))
                Text("6-month cash flow comparison")
                    .font(.caption)
                    .foregroundStyle(SpendWiseTheme.secondaryText(for: colorScheme))
            }

            if !hasAnyTrendData {
                chartEmptyPlaceholder("Insufficient cash flow history to compare income and expenses.")
            } else {
                Chart {
                    ForEach(trendData) { item in
                        BarMark(
                            x: .value("Month", item.monthLabel),
                            y: .value("Amount", item.incomeDouble)
                        )
                        .foregroundStyle(by: .value("Type", "Income"))
                        .position(by: .value("Type", "Income"))
                        .cornerRadius(4)

                        BarMark(
                            x: .value("Month", item.monthLabel),
                            y: .value("Amount", item.expenseDouble)
                        )
                        .foregroundStyle(by: .value("Type", "Expense"))
                        .position(by: .value("Type", "Expense"))
                        .cornerRadius(4)
                    }
                }
                .chartForegroundStyleScale([
                    "Income": SpendWiseTheme.emeraldSuccess,
                    "Expense": SpendWiseTheme.coralExpense
                ])
                .chartYAxis {
                    AxisMarks(position: .leading) { value in
                        AxisGridLine(stroke: StrokeStyle(lineWidth: 0.5, dash: [3]))
                        AxisValueLabel {
                            if let amt = value.as(Double.self) {
                                Text(CurrencyFormatter.format(Decimal(amt), currency: settings.currency, compact: true))
                                    .font(.caption2)
                            }
                        }
                    }
                }
                .frame(height: 200)
            }
        }
        .spendWiseCard()
    }

    // MARK: - E. Insights Card

    private var insightsCard: some View {
        VStack(alignment: .leading, spacing: 12) {
            Label("Insights", systemImage: "lightbulb.fill")
                .font(.headline)
                .foregroundStyle(SpendWiseTheme.royalBlue)

            if let top = highestCategory {
                insightRow(
                    icon: top.category.iconName,
                    color: top.category.color,
                    text: "\(top.category.displayName) accounts for \(String(format: "%.1f%%", top.percentage)) (\(CurrencyFormatter.format(top.amount, currency: settings.currency))) of your \(DateHelpers.shortMonthTitle(for: selectedMonth)) spending."
                )
            }

            if let delta = monthOverMonthChange {
                let absDelta = String(format: "%.1f%%", abs(delta))
                let direction = delta > 0 ? "increased" : (delta < 0 ? "decreased" : "remained unchanged")
                let color = delta > 0 ? SpendWiseTheme.coralExpense : SpendWiseTheme.emeraldSuccess
                let icon = delta > 0 ? "arrow.up.right" : "arrow.down.right"
                insightRow(
                    icon: icon,
                    color: color,
                    text: delta == 0
                        ? "Your spending matched the previous month."
                        : "Monthly spending \(direction) by \(absDelta) compared to last month."
                )
            } else {
                insightRow(
                    icon: "clock.arrow.circlepath",
                    color: SpendWiseTheme.secondaryText(for: colorScheme),
                    text: "No expenses were recorded in the previous month for a month-over-month comparison."
                )
            }

            if let budgetStatus = overallMonthlyBudgetStatus {
                let pct = String(format: "%.1f%%", budgetStatus.utilizationPercentage)
                let color: Color = budgetStatus.isExceeded
                    ? SpendWiseTheme.coralExpense
                    : (budgetStatus.isApproachingLimit ? SpendWiseTheme.amberWarning : SpendWiseTheme.emeraldSuccess)

                insightRow(
                    icon: "target",
                    color: color,
                    text: "You have used \(pct) of your \(CurrencyFormatter.format(budgetStatus.budget.budgetAmount, currency: settings.currency)) overall budget for \(DateHelpers.shortMonthTitle(for: selectedMonth))."
                )
            } else {
                insightRow(
                    icon: "target",
                    color: SpendWiseTheme.royalBlue,
                    text: "Set an overall monthly budget in the Budgets tab to track utilization insights."
                )
            }
        }
        .spendWiseCard()
    }

    private func insightRow(icon: String, color: Color, text: String) -> some View {
        HStack(alignment: .top, spacing: 10) {
            Image(systemName: icon)
                .font(.subheadline.weight(.semibold))
                .foregroundStyle(color)
                .frame(width: 24, height: 24)
                .background(Circle().fill(color.opacity(0.14)))

            Text(text)
                .font(.subheadline)
                .foregroundStyle(SpendWiseTheme.primaryText(for: colorScheme))
                .fixedSize(horizontal: false, vertical: true)
        }
    }

    private func chartEmptyPlaceholder(_ message: String) -> some View {
        Text(message)
            .font(.subheadline)
            .foregroundStyle(SpendWiseTheme.secondaryText(for: colorScheme))
            .multilineTextAlignment(.center)
            .frame(maxWidth: .infinity)
            .padding(.vertical, 28)
    }

    private func emptyStateView(title: String, message: String) -> some View {
        VStack(spacing: 12) {
            Image(systemName: "chart.pie")
                .font(.system(size: 40))
                .foregroundStyle(SpendWiseTheme.royalBlue.opacity(0.8))
            Text(title)
                .font(.headline)
                .foregroundStyle(SpendWiseTheme.primaryText(for: colorScheme))
            Text(message)
                .font(.subheadline)
                .foregroundStyle(SpendWiseTheme.secondaryText(for: colorScheme))
                .multilineTextAlignment(.center)
        }
        .frame(maxWidth: .infinity)
        .padding(.vertical, 48)
        .spendWiseCard()
    }
}
