import SwiftUI
import SwiftData

struct SavingsGoalFormView: View {
    @Environment(\.modelContext) private var modelContext
    @Environment(\.dismiss) private var dismiss

    @Bindable var settings: UserSettings
    let goalToEdit: SavingsGoal?

    @State private var goalTitle: String = ""
    @State private var targetAmountText: String = ""
    @State private var currentAmountText: String = "0"
    @State private var targetDate: Date = Calendar.current.date(byAdding: .month, value: 6, to: Date()) ?? Date()
    @State private var validationMessage: String?
    @State private var showDeleteConfirmation = false

    init(settings: UserSettings, goalToEdit: SavingsGoal?) {
        self.settings = settings
        self.goalToEdit = goalToEdit

        if let existing = goalToEdit {
            _goalTitle = State(initialValue: existing.goalTitle)
            _targetAmountText = State(initialValue: CurrencyFormatter.editableString(from: existing.targetAmount))
            _currentAmountText = State(initialValue: CurrencyFormatter.editableString(from: existing.currentAmount))
            _targetDate = State(initialValue: existing.targetDate)
        }
    }

    private var parsedTarget: Decimal? {
        CurrencyFormatter.parseDecimal(targetAmountText)
    }

    private var parsedCurrent: Decimal {
        CurrencyFormatter.parseDecimal(currentAmountText) ?? .zero
    }

    private var isValid: Bool {
        let trimmed = goalTitle.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !trimmed.isEmpty, let target = parsedTarget, target > 0 else { return false }
        return parsedCurrent >= 0
    }

    var body: some View {
        NavigationStack {
            Form {
                Section("Goal Details") {
                    TextField("Goal Title (e.g., New Laptop)", text: $goalTitle)
                        .textInputAutocapitalization(.words)

                    HStack {
                        Text("Target")
                            .foregroundStyle(.secondary)
                        Spacer()
                        Text(settings.currency.symbol)
                            .foregroundStyle(.secondary)
                        TextField("1200.00", text: $targetAmountText)
                            .keyboardType(.decimalPad)
                            .multilineTextAlignment(.trailing)
                            .monospacedDigit()
                    }

                    HStack {
                        Text("Saved So Far")
                            .foregroundStyle(.secondary)
                        Spacer()
                        Text(settings.currency.symbol)
                            .foregroundStyle(.secondary)
                        TextField("0.00", text: $currentAmountText)
                            .keyboardType(.decimalPad)
                            .multilineTextAlignment(.trailing)
                            .monospacedDigit()
                    }

                    DatePicker("Target Date", selection: $targetDate, displayedComponents: .date)
                }

                if let target = parsedTarget, target > 0 {
                    let previewProgress = FinancialCalculator.savingsProgress(currentAmount: parsedCurrent, targetAmount: target)
                    Section("Progress Preview") {
                        VStack(alignment: .leading, spacing: 8) {
                            HStack {
                                Text("Completion")
                                Spacer()
                                Text(String(format: "%.1f%%", previewProgress))
                                    .fontWeight(.semibold)
                                    .monospacedDigit()
                            }
                            ProgressView(value: previewProgress / 100.0)
                                .tint(SpendWiseTheme.royalBlue)
                        }
                    }
                }

                if let error = validationMessage {
                    Section {
                        Label(error, systemImage: "exclamationmark.triangle.fill")
                            .foregroundStyle(SpendWiseTheme.coralExpense)
                    }
                }

                if goalToEdit != nil {
                    Section {
                        Button(role: .destructive) {
                            showDeleteConfirmation = true
                        } label: {
                            HStack {
                                Spacer()
                                Label("Delete Savings Goal", systemImage: "trash")
                                Spacer()
                            }
                        }
                    }
                }
            }
            .navigationTitle(goalToEdit == nil ? "New Savings Goal" : "Edit Savings Goal")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Cancel") { dismiss() }
                }
                ToolbarItem(placement: .confirmationAction) {
                    Button("Save") { saveGoal() }
                        .fontWeight(.semibold)
                        .disabled(!isValid)
                }
            }
            .confirmationDialog(
                "Delete this savings goal?",
                isPresented: $showDeleteConfirmation,
                titleVisibility: .visible
            ) {
                Button("Delete", role: .destructive) {
                    if let existing = goalToEdit {
                        modelContext.delete(existing)
                        try? modelContext.save()
                    }
                    dismiss()
                }
                Button("Cancel", role: .cancel) {}
            }
        }
    }

    private func saveGoal() {
        let trimmed = goalTitle.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !trimmed.isEmpty else {
            validationMessage = "Please enter a goal title."
            return
        }
        guard let target = parsedTarget, target > 0 else {
            validationMessage = "Target amount must be greater than zero."
            return
        }
        let current = max(parsedCurrent, .zero)

        if let existing = goalToEdit {
            existing.goalTitle = trimmed
            existing.targetAmount = target
            existing.currentAmount = current
            existing.targetDate = targetDate
        } else {
            let newGoal = SavingsGoal(
                goalTitle: trimmed,
                targetAmount: target,
                currentAmount: current,
                targetDate: targetDate
            )
            modelContext.insert(newGoal)
        }

        try? modelContext.save()
        dismiss()
    }
}
