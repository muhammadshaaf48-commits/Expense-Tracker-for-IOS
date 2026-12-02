import SwiftUI

struct ExportReportView: View {
    @Environment(\.dismiss) private var dismiss

    let transactions: [Transaction]
    let budgets: [Budget]
    let goals: [SavingsGoal]
    let settings: UserSettings
    let selectedMonth: Date

    @State private var selectedScope: ExportScope = .selectedMonth
    @State private var selectedFormat: ExportFormat = .pdf
    @State private var generatedURL: URL?
    @State private var isGenerating = false
    @State private var errorMessage: String?

    var body: some View {
        NavigationStack {
            Form {
                Section("Report Options") {
                    Picker("Time Scope", selection: $selectedScope) {
                        ForEach(ExportScope.allCases) { scope in
                            Text(scope == .selectedMonth ? DateHelpers.monthYearTitle(for: selectedMonth) : scope.rawValue)
                                .tag(scope)
                        }
                    }
                    .onChange(of: selectedScope) { _, _ in generatedURL = nil }

                    Picker("Export Format", selection: $selectedFormat) {
                        ForEach(ExportFormat.allCases) { format in
                            Text(format.rawValue).tag(format)
                        }
                    }
                    .onChange(of: selectedFormat) { _, _ in generatedURL = nil }
                }

                Section("Included Data") {
                    LabeledContent("Currency", value: settings.currency.displayName)
                    LabeledContent("Transactions", value: "\(scopedTransactionCount)")
                    LabeledContent("Budgets", value: "\(budgets.count)")
                    LabeledContent("Savings Goals", value: "\(goals.count)")
                }

                if let error = errorMessage {
                    Section {
                        Label(error, systemImage: "exclamationmark.triangle.fill")
                            .foregroundStyle(SpendWiseTheme.coralExpense)
                    }
                }

                Section {
                    if let url = generatedURL {
                        ShareLink(item: url) {
                            HStack {
                                Spacer()
                                Label("Share or Save \(selectedFormat == .csv ? "CSV" : "PDF")", systemImage: "square.and.arrow.up")
                                    .font(.headline)
                                Spacer()
                            }
                        }
                        .tint(SpendWiseTheme.emeraldSuccess)
                    } else {
                        Button {
                            generateReport()
                        } label: {
                            HStack {
                                Spacer()
                                if isGenerating {
                                    ProgressView()
                                        .padding(.trailing, 6)
                                }
                                Text(isGenerating ? "Preparing Report..." : "Prepare \(selectedFormat == .csv ? "CSV" : "PDF") Report")
                                    .font(.headline)
                                Spacer()
                            }
                        }
                        .disabled(isGenerating)
                    }
                }
            }
            .navigationTitle("Export Report")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Close") { dismiss() }
                }
            }
        }
    }

    private var scopedTransactionCount: Int {
        switch selectedScope {
        case .selectedMonth:
            return FinancialCalculator.transactions(inMonth: selectedMonth, from: transactions).count
        case .allTime:
            return transactions.count
        }
    }

    private func generateReport() {
        isGenerating = true
        errorMessage = nil

        do {
            let url: URL
            switch selectedFormat {
            case .csv:
                url = try ExportService.generateCSV(
                    transactions: transactions,
                    budgets: budgets,
                    goals: goals,
                    settings: settings,
                    scope: selectedScope,
                    selectedMonth: selectedMonth
                )
            case .pdf:
                url = try ExportService.generatePDF(
                    transactions: transactions,
                    budgets: budgets,
                    goals: goals,
                    settings: settings,
                    scope: selectedScope,
                    selectedMonth: selectedMonth
                )
            }
            generatedURL = url
        } catch {
            errorMessage = "Failed to generate report: \(error.localizedDescription)"
        }

        isGenerating = false
    }
}
