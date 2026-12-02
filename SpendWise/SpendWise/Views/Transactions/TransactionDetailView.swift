import SwiftUI
import SwiftData

struct TransactionDetailView: View {
    @Environment(\.modelContext) private var modelContext
    @Environment(\.dismiss) private var dismiss
    @Environment(\.colorScheme) private var colorScheme

    let transaction: Transaction
    @Bindable var settings: UserSettings

    @State private var showEditSheet = false
    @State private var showDeleteConfirmation = false

    var body: some View {
        NavigationStack {
            ZStack {
                SpendWiseTheme.background(for: colorScheme)
                    .ignoresSafeArea()

                ScrollView {
                    VStack(spacing: 18) {
                        // Header Amount Card
                        VStack(spacing: 12) {
                            CategoryIconView(category: transaction.category, size: 60)

                            Text(transaction.title)
                                .font(.title3.weight(.bold))
                                .foregroundStyle(SpendWiseTheme.primaryText(for: colorScheme))
                                .multilineTextAlignment(.center)

                            Text(CurrencyFormatter.format(transaction.amount, currency: settings.currency, explicitType: transaction.type))
                                .font(.system(size: 32, weight: .bold, design: .rounded).monospacedDigit())
                                .foregroundStyle(transaction.type.accentColor)

                            Text(transaction.type.displayName)
                                .font(.caption.weight(.semibold))
                                .padding(.horizontal, 12)
                                .padding(.vertical, 4)
                                .background(
                                    Capsule()
                                        .fill(transaction.type.accentColor.opacity(0.14))
                                )
                                .foregroundStyle(transaction.type.accentColor)
                        }
                        .frame(maxWidth: .infinity)
                        .spendWiseCard(padding: 22)

                        // Metadata Card
                        VStack(spacing: 14) {
                            detailRow(label: "Category", value: transaction.category.displayName, icon: transaction.category.iconName)
                            Divider()
                            detailRow(label: "Date & Time", value: DateHelpers.readableDateTime(transaction.date), icon: "calendar")
                            Divider()
                            detailRow(label: "Payment Method", value: transaction.paymentMethod.displayName, icon: transaction.paymentMethod.iconName)

                            if !transaction.note.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty {
                                Divider()
                                VStack(alignment: .leading, spacing: 6) {
                                    Label("Notes", systemImage: "note.text")
                                        .font(.caption.weight(.semibold))
                                        .foregroundStyle(SpendWiseTheme.secondaryText(for: colorScheme))
                                    Text(transaction.note)
                                        .font(.subheadline)
                                        .foregroundStyle(SpendWiseTheme.primaryText(for: colorScheme))
                                }
                                .frame(maxWidth: .infinity, alignment: .leading)
                            }
                        }
                        .spendWiseCard()

                        Button(role: .destructive) {
                            showDeleteConfirmation = true
                        } label: {
                            Label("Delete Transaction", systemImage: "trash")
                                .font(.subheadline.weight(.semibold))
                                .frame(maxWidth: .infinity)
                                .padding(.vertical, 14)
                                .background(
                                    RoundedRectangle(cornerRadius: 14, style: .continuous)
                                        .fill(SpendWiseTheme.coralExpense.opacity(0.12))
                                )
                        }
                    }
                    .padding(16)
                }
            }
            .navigationTitle("Transaction Details")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Close") {
                        dismiss()
                    }
                }
                ToolbarItem(placement: .topBarTrailing) {
                    Button("Edit") {
                        showEditSheet = true
                    }
                    .fontWeight(.semibold)
                }
            }
            .sheet(isPresented: $showEditSheet) {
                TransactionFormView(settings: settings, transactionToEdit: transaction)
            }
            .confirmationDialog(
                "Delete this transaction?",
                isPresented: $showDeleteConfirmation,
                titleVisibility: .visible
            ) {
                Button("Delete", role: .destructive) {
                    modelContext.delete(transaction)
                    try? modelContext.save()
                    dismiss()
                }
                Button("Cancel", role: .cancel) {}
            } message: {
                Text("Deleting this transaction will immediately update your balance and reports.")
            }
        }
    }

    private func detailRow(label: String, value: String, icon: String) -> some View {
        HStack {
            Label(label, systemImage: icon)
                .font(.subheadline)
                .foregroundStyle(SpendWiseTheme.secondaryText(for: colorScheme))
            Spacer()
            Text(value)
                .font(.subheadline.weight(.semibold))
                .foregroundStyle(SpendWiseTheme.primaryText(for: colorScheme))
        }
    }
}
