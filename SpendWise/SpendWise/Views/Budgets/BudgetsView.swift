import SwiftUI
import SwiftData

struct BudgetsView: View {
    @Environment(\.modelContext) private var modelContext
    @Environment(\.colorScheme) private var colorScheme
    @Query private var budgets: [Budget]
    @Query(sort: \Transaction.date, order: .reverse) private var transactions: [Transaction]
    @Query(sort: \SavingsGoal.targetDate, order: .forward) private var goals: [SavingsGoal]

    @Bindable var settings: UserSettings
    @Binding var selectedMonth: Date

    @State private var showAddBudget = false
    @State private var budgetToEdit: Budget?
    @State private var showAddGoal = false
    @State private var goalToEdit: SavingsGoal?
    @State private var goalForContribution: SavingsGoal?
    @State private var contributionText = ""

    private var selectedMonthId: String {
        DateHelpers.monthIdentifier(for: selectedMonth)
    }

    private var monthBudgets: [Budget] {
        budgets.filter { $0.monthIdentifier == selectedMonthId }
    }

    private var overallBudget: Budget? {
        monthBudgets.first { $0.isOverallBudget }
    }

    private var categoryBudgets: [Budget] {
        monthBudgets
            .filter { !$0.isOverallBudget }
            .sorted { ($0.category?.displayName ?? "") < ($1.category?.displayName ?? "") }
    }

    var body: some View {
        NavigationStack {
            ZStack {
                SpendWiseTheme.background(for: colorScheme)
                    .ignoresSafeArea()

                ScrollView {
                    VStack(spacing: SpendWiseTheme.sectionSpacing) {
                        MonthSelectorBar(selectedMonth: $selectedMonth)

                        overallBudgetSection

                        categoryBudgetsSection

                        savingsGoalsSection
                    }
                    .padding(.horizontal, SpendWiseTheme.horizontalPadding)
                    .padding(.vertical, 12)
                }
            }
            .navigationTitle("Budgets & Goals")
            .toolbar {
                ToolbarItem(placement: .topBarTrailing) {
                    Menu {
                        Button {
                            showAddBudget = true
                        } label: {
                            Label("Add Monthly Budget", systemImage: "chart.bar.doc.horizontal")
                        }
                        Button {
                            showAddGoal = true
                        } label: {
                            Label("Add Savings Goal", systemImage: "target")
                        }
                    } label: {
                        Image(systemName: "plus.circle.fill")
                            .font(.title3)
                            .foregroundStyle(SpendWiseTheme.royalBlue)
                    }
                    .accessibilityLabel("Add Budget or Savings Goal")
                }
            }
            .sheet(isPresented: $showAddBudget) {
                BudgetFormView(settings: settings, month: selectedMonth, budgetToEdit: nil)
            }
            .sheet(item: $budgetToEdit) { budget in
                BudgetFormView(settings: settings, month: selectedMonth, budgetToEdit: budget)
            }
            .sheet(isPresented: $showAddGoal) {
                SavingsGoalFormView(settings: settings, goalToEdit: nil)
            }
            .sheet(item: $goalToEdit) { goal in
                SavingsGoalFormView(settings: settings, goalToEdit: goal)
            }
            .alert(
                "Add Contribution",
                isPresented: Binding(
                    get: { goalForContribution != nil },
                    set: { if !$0 { goalForContribution = nil; contributionText = "" } }
                )
            ) {
                TextField("Amount (\(settings.currency.symbol))", text: $contributionText)
                    .keyboardType(.decimalPad)
                Button("Add") {
                    if let goal = goalForContribution,
                       let amount = CurrencyFormatter.parseDecimal(contributionText),
                       amount > 0 {
                        goal.currentAmount += amount
                        try? modelContext.save()
                    }
                    goalForContribution = nil
                    contributionText = ""
                }
                Button("Cancel", role: .cancel) {
                    goalForContribution = nil
                    contributionText = ""
                }
            } message: {
                if let goal = goalForContribution {
                    Text("Enter an amount to add toward \(goal.goalTitle).")
                }
            }
        }
    }

    // MARK: - Overall Monthly Budget

    private var overallBudgetSection: some View {
        VStack(alignment: .leading, spacing: 12) {
            HStack {
                Text("Overall Monthly Budget")
                    .font(.headline)
                    .foregroundStyle(SpendWiseTheme.primaryText(for: colorScheme))
                Spacer()
                if let overall = overallBudget {
                    Button("Edit") {
                        budgetToEdit = overall
                    }
                    .font(.subheadline.weight(.medium))
                    .foregroundStyle(SpendWiseTheme.royalBlue)
                }
            }

            if let overall = overallBudget {
                let status = FinancialCalculator.evaluateBudget(overall, transactions: transactions)
                budgetProgressCard(status: status, isOverall: true)
            } else {
                VStack(spacing: 10) {
                    Text("No overall budget set for \(DateHelpers.monthYearTitle(for: selectedMonth))")
                        .font(.subheadline)
                        .foregroundStyle(SpendWiseTheme.secondaryText(for: colorScheme))
                    Button("Set Monthly Budget") {
                        showAddBudget = true
                    }
                    .buttonStyle(.borderedProminent)
                    .tint(SpendWiseTheme.royalBlue)
                }
                .frame(maxWidth: .infinity)
                .padding(.vertical, 12)
            }
        }
        .spendWiseCard()
    }

    // MARK: - Category Budgets

    private var categoryBudgetsSection: some View {
        VStack(alignment: .leading, spacing: 12) {
            HStack {
                Text("Category Budgets")
                    .font(.headline)
                    .foregroundStyle(SpendWiseTheme.primaryText(for: colorScheme))
                Spacer()
                Button {
                    showAddBudget = true
                } label: {
                    Label("Add", systemImage: "plus")
                        .font(.subheadline.weight(.semibold))
                        .foregroundStyle(SpendWiseTheme.royalBlue)
                }
            }

            if categoryBudgets.isEmpty {
                Text("Add category budgets (e.g., Food & Dining, Transportation) to monitor spending per category.")
                    .font(.subheadline)
                    .foregroundStyle(SpendWiseTheme.secondaryText(for: colorScheme))
                    .padding(.vertical, 8)
            } else {
                VStack(spacing: 14) {
                    ForEach(categoryBudgets) { budget in
                        let status = FinancialCalculator.evaluateBudget(budget, transactions: transactions)
                        Button {
                            budgetToEdit = budget
                        } label: {
                            budgetProgressCard(status: status, isOverall: false)
                        }
                        .buttonStyle(.plain)

                        if budget.id != categoryBudgets.last?.id {
                            Divider()
                        }
                    }
                }
            }
        }
        .spendWiseCard()
    }

    private func budgetProgressCard(status: BudgetStatus, isOverall: Bool) -> some View {
        let barColor: Color = status.isExceeded
            ? SpendWiseTheme.coralExpense
            : (status.isApproachingLimit ? SpendWiseTheme.amberWarning : SpendWiseTheme.emeraldSuccess)

        let clampedProgress = min(max(status.utilizationPercentage / 100.0, 0), 1.0)

        return VStack(alignment: .leading, spacing: 10) {
            HStack(spacing: 10) {
                if let cat = status.budget.category {
                    CategoryIconView(category: cat, size: 36)
                }
                VStack(alignment: .leading, spacing: 2) {
                    Text(isOverall ? DateHelpers.monthYearTitle(for: selectedMonth) : status.budget.displayTitle)
                        .font(.subheadline.weight(.semibold))
                        .foregroundStyle(SpendWiseTheme.primaryText(for: colorScheme))

                    Text("Budget: \(CurrencyFormatter.format(status.budget.budgetAmount, currency: settings.currency))")
                        .font(.caption)
                        .foregroundStyle(SpendWiseTheme.secondaryText(for: colorScheme))
                }

                Spacer()

                if status.isExceeded {
                    statusBadge("Exceeded", color: SpendWiseTheme.coralExpense)
                } else if status.isApproachingLimit {
                    statusBadge("Approaching", color: SpendWiseTheme.amberWarning)
                } else {
                    Text(String(format: "%.0f%%", status.utilizationPercentage))
                        .font(.subheadline.weight(.bold).monospacedDigit())
                        .foregroundStyle(barColor)
                }
            }

            ProgressView(value: clampedProgress)
                .tint(barColor)
                .scaleEffect(x: 1, y: 1.5, anchor: .center)

            HStack {
                Text("Spent: \(CurrencyFormatter.format(status.spent, currency: settings.currency))")
                    .font(.caption.weight(.medium).monospacedDigit())
                    .foregroundStyle(SpendWiseTheme.secondaryText(for: colorScheme))

                Spacer()

                if status.remaining >= 0 {
                    Text("Remaining: \(CurrencyFormatter.format(status.remaining, currency: settings.currency))")
                        .font(.caption.weight(.semibold).monospacedDigit())
                        .foregroundStyle(SpendWiseTheme.emeraldSuccess)
                } else {
                    Text("Over by \(CurrencyFormatter.format(abs(status.remaining), currency: settings.currency))")
                        .font(.caption.weight(.semibold).monospacedDigit())
                        .foregroundStyle(SpendWiseTheme.coralExpense)
                }
            }

            if status.isExceeded || status.isApproachingLimit {
                HStack(spacing: 6) {
                    Image(systemName: status.isExceeded ? "exclamationmark.octagon.fill" : "exclamationmark.triangle.fill")
                        .font(.caption)
                    Text(
                        status.isExceeded
                            ? "You have exceeded this budget limit (\(String(format: "%.1f%%", status.utilizationPercentage)))."
                            : "Approaching limit — \(String(format: "%.1f%%", status.utilizationPercentage)) utilized."
                    )
                    .font(.caption)
                }
                .foregroundStyle(barColor)
            }
        }
    }

    private func statusBadge(_ text: String, color: Color) -> some View {
        Text(text)
            .font(.caption2.weight(.bold))
            .padding(.horizontal, 8)
            .padding(.vertical, 4)
            .background(Capsule().fill(color.opacity(0.14)))
            .foregroundStyle(color)
    }

    // MARK: - Savings Goals

    private var savingsGoalsSection: some View {
        VStack(alignment: .leading, spacing: 12) {
            HStack {
                Text("Savings Goals")
                    .font(.headline)
                    .foregroundStyle(SpendWiseTheme.primaryText(for: colorScheme))
                Spacer()
                Button {
                    showAddGoal = true
                } label: {
                    Label("New Goal", systemImage: "plus")
                        .font(.subheadline.weight(.semibold))
                        .foregroundStyle(SpendWiseTheme.royalBlue)
                }
            }

            if goals.isEmpty {
                VStack(spacing: 10) {
                    Image(systemName: "target")
                        .font(.title2)
                        .foregroundStyle(SpendWiseTheme.secondaryText(for: colorScheme))
                    Text("Create a savings goal like an emergency fund, laptop, or trip to track progress.")
                        .font(.subheadline)
                        .foregroundStyle(SpendWiseTheme.secondaryText(for: colorScheme))
                        .multilineTextAlignment(.center)
                }
                .frame(maxWidth: .infinity)
                .padding(.vertical, 16)
            } else {
                VStack(spacing: 14) {
                    ForEach(goals) { goal in
                        savingsGoalRow(goal)
                        if goal.id != goals.last?.id {
                            Divider()
                        }
                    }
                }
            }
        }
        .spendWiseCard()
    }

    private func savingsGoalRow(_ goal: SavingsGoal) -> some View {
        let pct = goal.progressPercentage
        let tint = goal.isCompleted ? SpendWiseTheme.emeraldSuccess : SpendWiseTheme.royalBlue

        return VStack(alignment: .leading, spacing: 10) {
            HStack {
                VStack(alignment: .leading, spacing: 2) {
                    Text(goal.goalTitle)
                        .font(.subheadline.weight(.semibold))
                        .foregroundStyle(SpendWiseTheme.primaryText(for: colorScheme))
                    Text("Target Date: \(DateHelpers.fullReadableDate(goal.targetDate))")
                        .font(.caption)
                        .foregroundStyle(SpendWiseTheme.secondaryText(for: colorScheme))
                }
                Spacer()
                Text(String(format: "%.1f%%", pct))
                    .font(.subheadline.weight(.bold).monospacedDigit())
                    .foregroundStyle(tint)
            }

            ProgressView(value: pct / 100.0)
                .tint(tint)
                .scaleEffect(x: 1, y: 1.5, anchor: .center)

            HStack {
                Text("Saved: \(CurrencyFormatter.format(goal.currentAmount, currency: settings.currency))")
                    .font(.caption.weight(.medium).monospacedDigit())
                    .foregroundStyle(SpendWiseTheme.secondaryText(for: colorScheme))
                Spacer()
                Text("Target: \(CurrencyFormatter.format(goal.targetAmount, currency: settings.currency))")
                    .font(.caption.weight(.semibold).monospacedDigit())
                    .foregroundStyle(SpendWiseTheme.primaryText(for: colorScheme))
            }

            HStack(spacing: 10) {
                Button {
                    goalForContribution = goal
                    contributionText = ""
                } label: {
                    Label("Add Savings", systemImage: "plus.circle")
                        .font(.caption.weight(.semibold))
                        .padding(.horizontal, 10)
                        .padding(.vertical, 6)
                        .background(
                            RoundedRectangle(cornerRadius: 8, style: .continuous)
                                .fill(SpendWiseTheme.royalBlue.opacity(0.12))
                        )
                }
                .foregroundStyle(SpendWiseTheme.royalBlue)

                Button {
                    goalToEdit = goal
                } label: {
                    Label("Edit", systemImage: "pencil")
                        .font(.caption.weight(.semibold))
                        .padding(.horizontal, 10)
                        .padding(.vertical, 6)
                        .background(
                            RoundedRectangle(cornerRadius: 8, style: .continuous)
                                .fill(SpendWiseTheme.secondarySurface(for: colorScheme))
                        )
                }
                .foregroundStyle(SpendWiseTheme.primaryText(for: colorScheme))

                Spacer()
            }
        }
    }
}
