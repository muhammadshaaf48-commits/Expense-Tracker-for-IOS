import SwiftUI
import SwiftData

struct TransactionFormView: View {
    @Environment(\.modelContext) private var modelContext
    @Environment(\.dismiss) private var dismiss
    @Query private var allTransactions: [Transaction]
    @Query private var allBudgets: [Budget]

    @Bindable var settings: UserSettings
    let transactionToEdit: Transaction?

    @State private var title: String = ""
    @State private var amountText: String = ""
    @State private var type: TransactionType
    @State private var category: TransactionCategory
    @State private var date: Date = Date()
    @State private var paymentMethod: PaymentMethod = .debitCard
    @State private var note: String = ""

    @State private var validationMessage: String?
    @State private var showDeleteConfirmation = false

    init(
        settings: UserSettings,
        initialType: TransactionType = .expense,
        transactionToEdit: Transaction? = nil
    ) {
        self.settings = settings
        self.transactionToEdit = transactionToEdit

        if let tx = transactionToEdit {
            _title = State(initialValue: tx.title)
            _amountText = State(initialValue: CurrencyFormatter.editableString(from: tx.amount))
            _type = State(initialValue: tx.type)
            _category = State(initialValue: tx.category)
            _date = State(initialValue: tx.date)
            _paymentMethod = State(initialValue: tx.paymentMethod)
            _note = State(initialValue: tx.note)
        } else {
            _type = State(initialValue: initialType)
            _category = State(initialValue: initialType == .expense ? .foodAndDining : .salary)
        }
    }

    private var availableCategories: [TransactionCategory] {
        TransactionCategory.categories(for: type)
    }

    private var parsedAmount: Decimal? {
        CurrencyFormatter.parseDecimal(amountText)
    }

    private var isFormValid: Bool {
        let trimmedTitle = title.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !trimmedTitle.isEmpty else { return false }
        guard let amt = parsedAmount, amt > 0 else { return false }
        return true
    }

    var body: some View {
        NavigationStack {
            Form {
                Section {
                    Picker("Transaction Type", selection: $type) {
                        ForEach(TransactionType.allCases) { option in
                            Text(option.displayName).tag(option)
                        }
                    }
                    .pickerStyle(.segmented)
                    .onChange(of: type) { _, newType in
                        let validCategories = TransactionCategory.categories(for: newType)
                        if !validCategories.contains(category), let first = validCategories.first {
                            category = first
                        }
                    }
                }

                Section("Details") {
                    TextField("Title (e.g., Grocery Store)", text: $title)
                        .textInputAutocapitalization(.words)

                    HStack {
                        Text(settings.currency.symbol)
                            .font(.headline)
                            .foregroundStyle(.secondary)
                        TextField("0.00", text: $amountText)
                            .keyboardType(.decimalPad)
                            .font(.headline.monospacedDigit())
                    }

                    Picker("Category", selection: $category) {
                        ForEach(availableCategories) { cat in
                            Label(cat.displayName, systemImage: cat.iconName)
                                .tag(cat)
                        }
                    }

                    DatePicker("Date", selection: $date, displayedComponents: [.date, .hourAndMinute])

                    Picker("Payment Method", selection: $paymentMethod) {
                        ForEach(PaymentMethod.allCases) { method in
                            Label(method.displayName, systemImage: method.iconName)
                                .tag(method)
                        }
                    }
                }

                Section("Notes (Optional)") {
                    TextField("Add a description or memo...", text: $note, axis: .vertical)
                        .lineLimit(3...6)
                }

                if let error = validationMessage {
                    Section {
                        Label(error, systemImage: "exclamationmark.triangle.fill")
                            .foregroundStyle(SpendWiseTheme.coralExpense)
                            .font(.subheadline)
                    }
                }

                if transactionToEdit != nil {
                    Section {
                        Button(role: .destructive) {
                            showDeleteConfirmation = true
                        } label: {
                            HStack {
                                Spacer()
                                Label("Delete Transaction", systemImage: "trash")
                                Spacer()
                            }
                        }
                    }
                }
            }
            .navigationTitle(transactionToEdit == nil ? "New \(type.displayName)" : "Edit Transaction")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Cancel") {
                        dismiss()
                    }
                }
                ToolbarItem(placement: .confirmationAction) {
                    Button("Save") {
                        saveTransaction()
                    }
                    .fontWeight(.semibold)
                    .disabled(!isFormValid)
                }
            }
            .confirmationDialog(
                "Delete this transaction?",
                isPresented: $showDeleteConfirmation,
                titleVisibility: .visible
            ) {
                Button("Delete", role: .destructive) {
                    deleteTransaction()
                }
                Button("Cancel", role: .cancel) {}
            } message: {
                Text("This action cannot be undone and will recalculate your balance and analytics.")
            }
        }
    }

    private func saveTransaction() {
        let trimmedTitle = title.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !trimmedTitle.isEmpty else {
            validationMessage = "Please enter a transaction title."
            return
        }
        guard let amount = parsedAmount, amount > 0 else {
            validationMessage = "Amount must be greater than zero."
            return
        }

        let trimmedNote = note.trimmingCharacters(in: .whitespacesAndNewlines)

        if let existing = transactionToEdit {
            existing.title = trimmedTitle
            existing.amount = amount
            existing.type = type
            existing.category = category
            existing.date = date
            existing.paymentMethod = paymentMethod
            existing.note = trimmedNote
            existing.updatedAt = Date()
        } else {
            let newTransaction = Transaction(
                title: trimmedTitle,
                amount: amount,
                type: type,
                category: category,
                date: date,
                paymentMethod: paymentMethod,
                note: trimmedNote
            )
            modelContext.insert(newTransaction)
        }

        do {
            try modelContext.save()
            if type == .expense {
                let latestTransactions = (try? modelContext.fetch(FetchDescriptor<Transaction>())) ?? allTransactions
                let latestBudgets = (try? modelContext.fetch(FetchDescriptor<Budget>())) ?? allBudgets
                Task {
                    await NotificationManager.shared.evaluateBudgetAlerts(
                        budgets: latestBudgets,
                        transactions: latestTransactions,
                        settings: settings
                    )
                }
            }
            dismiss()
        } catch {
            validationMessage = "Could not save transaction: \(error.localizedDescription)"
        }
    }

    private func deleteTransaction() {
        if let existing = transactionToEdit {
            modelContext.delete(existing)
            try? modelContext.save()
        }
        dismiss()
    }
}
