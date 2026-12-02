import SwiftUI

struct CategoryIconView: View {
    let category: TransactionCategory
    var size: CGFloat = 42

    var body: some View {
        ZStack {
            RoundedRectangle(cornerRadius: size * 0.28, style: .continuous)
                .fill(category.color.opacity(0.14))
                .frame(width: size, height: size)

            Image(systemName: category.iconName)
                .font(.system(size: size * 0.44, weight: .semibold))
                .foregroundStyle(category.color)
        }
        .accessibilityHidden(true)
    }
}
