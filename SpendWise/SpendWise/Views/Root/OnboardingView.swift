import SwiftUI
import SwiftData

struct OnboardingView: View {
    @Environment(\.modelContext) private var modelContext
    @Environment(\.colorScheme) private var colorScheme
    @Bindable var settings: UserSettings

    @State private var currentPage = 0
    @State private var nameInput = ""
    @State private var startingBalanceInput = ""
    @State private var selectedCurrency: CurrencyOption = .usd
    @State private var loadSampleData = false

    private let slides: [(icon: String, color: Color, title: String, subtitle: String)] = [
        (
            "wallet.pass.fill",
            SpendWiseTheme.royalBlue,
            "Track Every Dollar Clearly",
            "Log daily income and expenses in seconds with clean categories and automatic balance updates."
        ),
        (
            "chart.pie.fill",
            SpendWiseTheme.emeraldSuccess,
            "Real Insights & Budgets",
            "Monitor monthly budgets, visualize category breakdowns, and stay ahead of spending limits."
        ),
        (
            "target",
            SpendWiseTheme.primaryNavy,
            "Reach Your Savings Goals",
            "Set targets with timelines, export CSV or PDF reports, and keep all data privately on your iPhone."
        )
    ]

    var body: some View {
        NavigationStack {
            ZStack {
                SpendWiseTheme.background(for: colorScheme)
                    .ignoresSafeArea()

                VStack(spacing: 0) {
                    HStack {
                        Text("SpendWise")
                            .font(.headline.weight(.bold))
                            .foregroundStyle(SpendWiseTheme.primaryText(for: colorScheme))
                        Spacer()
                        if currentPage < 3 {
                            Button("Skip") {
                                completeOnboarding()
                            }
                            .font(.subheadline.weight(.medium))
                            .foregroundStyle(SpendWiseTheme.royalBlue)
                        }
                    }
                    .padding(.horizontal, 20)
                    .padding(.top, 12)

                    TabView(selection: $currentPage) {
                        ForEach(Array(slides.enumerated()), id: \.offset) { index, slide in
                            VStack(spacing: 24) {
                                Spacer()
                                ZStack {
                                    Circle()
                                        .fill(slide.color.opacity(0.14))
                                        .frame(width: 112, height: 112)
                                    Image(systemName: slide.icon)
                                        .font(.system(size: 46, weight: .semibold))
                                        .foregroundStyle(slide.color)
                                }

                                VStack(spacing: 12) {
                                    Text(slide.title)
                                        .font(.title2.weight(.bold))
                                        .multilineTextAlignment(.center)
                                        .foregroundStyle(SpendWiseTheme.primaryText(for: colorScheme))

                                    Text(slide.subtitle)
                                        .font(.body)
                                        .multilineTextAlignment(.center)
                                        .foregroundStyle(SpendWiseTheme.secondaryText(for: colorScheme))
                                        .padding(.horizontal, 24)
                                }
                                Spacer()
                            }
                            .tag(index)
                        }

                        // Step 4: Optional Local Profile Setup (no login required)
                        ScrollView {
                            VStack(alignment: .leading, spacing: 20) {
                                VStack(alignment: .leading, spacing: 6) {
                                    Text("Personalize Your Ledger")
                                        .font(.title2.weight(.bold))
                                        .foregroundStyle(SpendWiseTheme.primaryText(for: colorScheme))

                                    Text("Optional setup — all records stay locally on your device with no account required.")
                                        .font(.subheadline)
                                        .foregroundStyle(SpendWiseTheme.secondaryText(for: colorScheme))
                                }

                                VStack(alignment: .leading, spacing: 14) {
                                    VStack(alignment: .leading, spacing: 6) {
                                        Text("Your Name (Optional)")
                                            .font(.caption.weight(.semibold))
                                            .foregroundStyle(SpendWiseTheme.secondaryText(for: colorScheme))
                                        TextField("e.g., Alex Morgan", text: $nameInput)
                                            .textFieldStyle(.roundedBorder)
                                            .textContentType(.name)
                                    }

                                    VStack(alignment: .leading, spacing: 6) {
                                        Text("Preferred Currency")
                                            .font(.caption.weight(.semibold))
                                            .foregroundStyle(SpendWiseTheme.secondaryText(for: colorScheme))
                                        Picker("Preferred Currency", selection: $selectedCurrency) {
                                            ForEach(CurrencyOption.allCases) { option in
                                                Text(option.displayName).tag(option)
                                            }
                                        }
                                        .pickerStyle(.menu)
                                        .frame(maxWidth: .infinity, alignment: .leading)
                                        .padding(10)
                                        .background(
                                            RoundedRectangle(cornerRadius: 10, style: .continuous)
                                                .fill(SpendWiseTheme.secondarySurface(for: colorScheme))
                                        )
                                    }

                                    VStack(alignment: .leading, spacing: 6) {
                                        Text("Starting Balance (Optional)")
                                            .font(.caption.weight(.semibold))
                                            .foregroundStyle(SpendWiseTheme.secondaryText(for: colorScheme))
                                        HStack {
                                            Text(selectedCurrency.symbol)
                                                .font(.subheadline.weight(.semibold))
                                                .foregroundStyle(SpendWiseTheme.secondaryText(for: colorScheme))
                                            TextField("0.00", text: $startingBalanceInput)
                                                .keyboardType(.decimalPad)
                                        }
                                        .padding(10)
                                        .background(
                                            RoundedRectangle(cornerRadius: 10, style: .continuous)
                                                .fill(SpendWiseTheme.secondarySurface(for: colorScheme))
                                        )
                                    }

                                    Toggle(isOn: $loadSampleData) {
                                        VStack(alignment: .leading, spacing: 2) {
                                            Text("Load Demo Data")
                                                .font(.subheadline.weight(.medium))
                                            Text("Populate sample transactions, budgets, and goals for previewing.")
                                                .font(.caption)
                                                .foregroundStyle(SpendWiseTheme.secondaryText(for: colorScheme))
                                        }
                                    }
                                    .tint(SpendWiseTheme.royalBlue)
                                    .padding(.top, 4)
                                }
                                .spendWiseCard()
                            }
                            .padding(20)
                        }
                        .tag(3)
                    }
                    .tabViewStyle(.page(indexDisplayMode: .always))

                    // Bottom Action Button
                    VStack(spacing: 12) {
                        Button {
                            if currentPage < 3 {
                                withAnimation(.easeInOut(duration: 0.25)) {
                                    currentPage += 1
                                }
                            } else {
                                completeOnboarding()
                            }
                        } label: {
                            Text(currentPage < 3 ? "Continue" : "Get Started")
                                .font(.headline)
                                .foregroundStyle(.white)
                                .frame(maxWidth: .infinity)
                                .padding(.vertical, 15)
                                .background(
                                    RoundedRectangle(cornerRadius: 14, style: .continuous)
                                        .fill(SpendWiseTheme.royalBlue)
                                )
                        }
                    }
                    .padding(.horizontal, 20)
                    .padding(.bottom, 24)
                }
            }
            .onAppear {
                selectedCurrency = settings.currency
            }
        }
    }

    private func completeOnboarding() {
        settings.name = nameInput.trimmingCharacters(in: .whitespacesAndNewlines)
        settings.currency = selectedCurrency
        if let parsed = CurrencyFormatter.parseDecimal(startingBalanceInput), parsed >= 0 {
            settings.startingBalance = parsed
        }
        if loadSampleData {
            DemoDataService.loadDemoData(into: modelContext, settings: settings)
        }
        settings.hasCompletedOnboarding = true
        try? modelContext.save()
    }
}
