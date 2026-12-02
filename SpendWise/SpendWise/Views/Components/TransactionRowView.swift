import SwiftUI

struct TransactionRowView: View {
    let transaction: Transaction
    let currency: CurrencyOption
    @Environment(\.colorScheme) private var colorScheme

    var body: some View {
        HStack(spacing: 12) {
            CategoryIconView(category: transaction.category, size: 44)

            VStack(alignment: .leading, spacing: 3) {
                Text(transaction.title)
                    .font(.subheadline.weight(.semibold))
                    .foregroundStyle(SpendWiseTheme.primaryText(for: colorScheme))
                    .lineLimit(1)

                HStack(spacing: 5) {
                    Text(transaction.category.displayName)
                    Text("•")
                    Text(DateHelpers.readableDate(transaction.date))
                }
                .font(.caption)
                .foregroundStyle(SpendWiseTheme.secondaryText(for: colorScheme))
                .lineLimit(1)
            }

            Spacer(minLength: 8)

            VStack(alignment: .trailing, spacing: 3) {
                Text(CurrencyFormatter.format(transaction.amount, currency: currency, explicitType: transaction.type))
                    .font(.subheadline.weight(.bold).monospacedDigit())
                    .foregroundStyle(transaction.type.accentColor)

                Text(transaction.paymentMethod.displayName)
                    .font(.caption2)
                    .foregroundStyle(SpendWiseTheme.secondaryText(for: colorScheme))
            }
        }
        .padding(.vertical, 4)
        .contentShape(Rectangle())
        .accessibilityElement(children: .combine)
        .accessibilityLabel(
            "\(transaction.title), \(transaction.type.displayName), \(transaction.category.displayName), \(CurrencyFormatter.format(transaction.amount, currency: currency)), on \(DateHelpers.fullReadableDate(transaction.date))"
        )
    }
}
