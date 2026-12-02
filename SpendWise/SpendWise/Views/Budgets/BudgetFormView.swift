import SwiftUI
import SwiftData

struct BudgetFormView: View {
    @Environment(\.modelContext) private var modelContext
    @Environment(\.dismiss) private var dismiss
    @Query private var existingBudgets: [Budget]

    @Bindable var settings: UserSettings
    let month: Date
    let budgetToEdit: Budget?

    @State private var isOverall: Bool = true
    @State private var selectedCategory: TransactionCategory = .foodAndDining
    @State private var amountText: String = ""
    @State private var validationMessage: String?
    @State private var showDeleteConfirmation = false

    init(settings: UserSettings, month: Date, budgetToEdit: Budget?) {
        self.settings = settings
        self.month = month
        self.budgetToEdit = budgetToEdit

        if let existing = budgetToEdit {
            _isOverall = State(initialValue: existing.isOverallBudget)
            _selectedCategory = State(initialValue: existing.category ?? .foodAndDining)
            _amountText = State(initialValue: CurrencyFormatter.editableString(from: existing.budgetAmount))
        }
    }

    private var parsedAmount: Decimal? {
        CurrencyFormatter.parseDecimal(amountText)
    }

    private var isValid: Bool {
        guard let amt = parsedAmount, amt > 0 else { return false }
        return true
    }

    var body: some View {
        NavigationStack {
            Form {
                Section("Scope • \(DateHelpers.monthYearTitle(for: month))") {
                    if budgetToEdit == nil {
                        Picker("Budget Type", selection: $isOverall) {
                            Text("Overall Monthly").tag(true)
                            Text("Category Specific").tag(false)
                        }
                        .pickerStyle(.segmented)
                    } else {
                        LabeledContent("Budget Type", value: isOverall ? "Overall Monthly Budget" : "Category Budget")
                    }

                    if !isOverall {
                        Picker("Expense Category", selection: $selectedCategory) {
                            ForEach(TransactionCategory.expenseCategories) { cat in
                                Label(cat.displayName, systemImage: cat.iconName).tag(cat)
                            }
                        }
                        .disabled(budgetToEdit != nil)
                    }
                }

                Section("Monthly Limit") {
                    HStack {
                        Text(settings.currency.symbol)
                            .font(.headline)
                            .foregroundStyle(.secondary)
                        TextField("1000.00", text: $amountText)
                            .keyboardType(.decimalPad)
                            .font(.headline.monospacedDigit())
                    }
                }

                if let error = validationMessage {
                    Section {
                        Label(error, systemImage: "exclamationmark.triangle.fill")
                            .foregroundStyle(SpendWiseTheme.coralExpense)
                    }
                }

                if budgetToEdit != nil {
                    Section {
                        Button(role: .destructive) {
                            showDeleteConfirmation = true
                        } label: {
                            HStack {
                                Spacer()
                                Label("Delete Budget", systemImage: "trash")
                                Spacer()
                            }
                        }
                    }
                }
            }
            .navigationTitle(budgetToEdit == nil ? "Set Budget" : "Edit Budget")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Cancel") { dismiss() }
                }
                ToolbarItem(placement: .confirmationAction) {
                    Button("Save") { saveBudget() }
                        .fontWeight(.semibold)
                        .disabled(!isValid)
                }
            }
            .confirmationDialog(
                "Delete this budget?",
                isPresented: $showDeleteConfirmation,
                titleVisibility: .visible
            ) {
                Button("Delete", role: .destructive) {
                    if let existing = budgetToEdit {
                        modelContext.delete(existing)
                        try? modelContext.save()
                    }
                    dismiss()
                }
                Button("Cancel", role: .cancel) {}
            }
        }
    }

    private func saveBudget() {
        guard let amount = parsedAmount, amount > 0 else {
            validationMessage = "Please enter a budget amount greater than zero."
            return
        }

        let monthId = DateHelpers.monthIdentifier(for: month)
        let targetCategory: TransactionCategory? = isOverall ? nil : selectedCategory

        if let existing = budgetToEdit {
            existing.budgetAmount = amount
        } else if let duplicate = existingBudgets.first(where: {
            $0.monthIdentifier == monthId && $0.category == targetCategory
        }) {
            duplicate.budgetAmount = amount
        } else {
            let newBudget = Budget(
                category: targetCategory,
                budgetAmount: amount,
                month: month
            )
            modelContext.insert(newBudget)
        }

        try? modelContext.save()
        dismiss()
    }
}
