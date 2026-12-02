import SwiftUI

struct AboutView: View {
    @Environment(\.dismiss) private var dismiss
    @Environment(\.colorScheme) private var colorScheme

    let appVersion: String

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(spacing: 20) {
                    VStack(spacing: 12) {
                        ZStack {
                            RoundedRectangle(cornerRadius: 24, style: .continuous)
                                .fill(SpendWiseTheme.primaryNavy)
                                .frame(width: 96, height: 96)

                            RoundedRectangle(cornerRadius: 16, style: .continuous)
                                .fill(SpendWiseTheme.royalBlue)
                                .frame(width: 58, height: 38)
                                .offset(y: -10)

                            RoundedRectangle(cornerRadius: 16, style: .continuous)
                                .fill(Color.white)
                                .frame(width: 64, height: 42)
                                .offset(y: 6)

                            HStack(spacing: 5) {
                                RoundedRectangle(cornerRadius: 2).fill(SpendWiseTheme.primaryNavy).frame(width: 6, height: 10)
                                RoundedRectangle(cornerRadius: 2).fill(SpendWiseTheme.royalBlue).frame(width: 6, height: 15)
                                RoundedRectangle(cornerRadius: 2).fill(SpendWiseTheme.emeraldSuccess).frame(width: 6, height: 20)
                            }
                            .offset(x: -10, y: 6)
                        }
                        .shadow(color: SpendWiseTheme.primaryNavy.opacity(0.2), radius: 12, x: 0, y: 6)

                        Text("SpendWise")
                            .font(.title2.weight(.bold))
                            .foregroundStyle(SpendWiseTheme.primaryText(for: colorScheme))

                        Text("Version \(appVersion)")
                            .font(.subheadline)
                            .foregroundStyle(SpendWiseTheme.secondaryText(for: colorScheme))
                    }
                    .padding(.top, 12)

                    VStack(alignment: .leading, spacing: 12) {
                        Text("About SpendWise")
                            .font(.headline)
                        Text("SpendWise is a native iOS personal finance companion designed for clarity, precision, and privacy. Track daily income and expenses, set monthly category budgets, monitor savings goals, and export professional CSV and PDF reports — all stored locally on your iPhone with SwiftData.")
                            .font(.subheadline)
                            .foregroundStyle(SpendWiseTheme.secondaryText(for: colorScheme))
                    }
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .spendWiseCard()

                    VStack(alignment: .leading, spacing: 12) {
                        Text("App Icon Concept")
                            .font(.headline)
                        Text("The SpendWise icon pairs a Deep Navy (#14213D) backdrop with a layered Royal Blue (#2563EB) card and Soft White (#F8FAFC) wallet shell, enclosing three ascending bars in Navy, Royal Blue, and Emerald Green (#16A34A) to symbolize calm financial control and steady savings growth.")
                            .font(.subheadline)
                            .foregroundStyle(SpendWiseTheme.secondaryText(for: colorScheme))
                    }
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .spendWiseCard()
                }
                .padding(16)
            }
            .background(SpendWiseTheme.background(for: colorScheme).ignoresSafeArea())
            .navigationTitle("About")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .confirmationAction) {
                    Button("Done") { dismiss() }
                }
            }
        }
    }
}
