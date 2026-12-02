import SwiftUI

struct MonthSelectorBar: View {
    @Binding var selectedMonth: Date
    @Environment(\.colorScheme) private var colorScheme

    private var isCurrentMonth: Bool {
        DateHelpers.isSameMonth(selectedMonth, Date())
    }

    var body: some View {
        HStack(spacing: 12) {
            Button {
                withAnimation(.easeInOut(duration: 0.2)) {
                    selectedMonth = DateHelpers.addingMonths(-1, to: selectedMonth)
                }
            } label: {
                Image(systemName: "chevron.left")
                    .font(.subheadline.weight(.semibold))
                    .foregroundStyle(SpendWiseTheme.primaryText(for: colorScheme))
                    .frame(width: 34, height: 34)
                    .background(
                        Circle()
                            .fill(SpendWiseTheme.secondarySurface(for: colorScheme))
                    )
            }
            .accessibilityLabel("Previous month")

            Spacer()

            Button {
                withAnimation(.easeInOut(duration: 0.2)) {
                    selectedMonth = DateHelpers.startOfMonth(for: Date())
                }
            } label: {
                HStack(spacing: 6) {
                    Image(systemName: "calendar")
                        .font(.caption.weight(.semibold))
                        .foregroundStyle(SpendWiseTheme.royalBlue)
                    Text(DateHelpers.monthYearTitle(for: selectedMonth))
                        .font(.subheadline.weight(.semibold))
                        .foregroundStyle(SpendWiseTheme.primaryText(for: colorScheme))
                    if !isCurrentMonth {
                        Text("• Today")
                            .font(.caption2.weight(.semibold))
                            .foregroundStyle(SpendWiseTheme.royalBlue)
                    }
                }
                .padding(.horizontal, 12)
                .padding(.vertical, 6)
            }
            .accessibilityLabel("Selected month: \(DateHelpers.monthYearTitle(for: selectedMonth)). Double tap to jump to current month.")

            Spacer()

            Button {
                withAnimation(.easeInOut(duration: 0.2)) {
                    selectedMonth = DateHelpers.addingMonths(1, to: selectedMonth)
                }
            } label: {
                Image(systemName: "chevron.right")
                    .font(.subheadline.weight(.semibold))
                    .foregroundStyle(SpendWiseTheme.primaryText(for: colorScheme))
                    .frame(width: 34, height: 34)
                    .background(
                        Circle()
                            .fill(SpendWiseTheme.secondarySurface(for: colorScheme))
                    )
            }
            .accessibilityLabel("Next month")
        }
        .padding(.horizontal, 10)
        .padding(.vertical, 8)
        .background(
            RoundedRectangle(cornerRadius: 14, style: .continuous)
                .fill(SpendWiseTheme.cardSurface(for: colorScheme))
                .overlay(
                    RoundedRectangle(cornerRadius: 14, style: .continuous)
                        .stroke(SpendWiseTheme.cardBorder(for: colorScheme), lineWidth: 1)
                )
        )
    }
}
