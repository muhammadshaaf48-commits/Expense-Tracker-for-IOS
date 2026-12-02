import SwiftUI

enum AppTab: Hashable {
    case home
    case transactions
    case analytics
    case budgets
    case profile
}

struct MainTabView: View {
    @Bindable var settings: UserSettings

    @State private var selectedTab: AppTab = .home
    @State private var selectedMonth: Date = DateHelpers.startOfMonth(for: Date())

    var body: some View {
        TabView(selection: $selectedTab) {
            HomeView(
                settings: settings,
                selectedMonth: $selectedMonth,
                onSwitchToTab: { tab in
                    selectedTab = tab
                }
            )
            .tabItem {
                Label("Home", systemImage: "house.fill")
            }
            .tag(AppTab.home)

            TransactionsView(
                settings: settings,
                selectedMonth: $selectedMonth
            )
            .tabItem {
                Label("Transactions", systemImage: "list.bullet.rectangle.portrait.fill")
            }
            .tag(AppTab.transactions)

            AnalyticsView(
                settings: settings,
                selectedMonth: $selectedMonth
            )
            .tabItem {
                Label("Analytics", systemImage: "chart.pie.fill")
            }
            .tag(AppTab.analytics)

            BudgetsView(
                settings: settings,
                selectedMonth: $selectedMonth
            )
            .tabItem {
                Label("Budgets", systemImage: "target")
            }
            .tag(AppTab.budgets)

            ProfileView(
                settings: settings,
                selectedMonth: $selectedMonth
            )
            .tabItem {
                Label("Profile", systemImage: "person.crop.circle.fill")
            }
            .tag(AppTab.profile)
        }
        .tint(SpendWiseTheme.royalBlue)
    }
}
