import SwiftUI
import SwiftData

struct RootView: View {
    @Environment(\.modelContext) private var modelContext
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @Query private var settingsList: [UserSettings]

    @State private var showSplash = true

    private var activeSettings: UserSettings? {
        settingsList.first
    }

    var body: some View {
        ZStack {
            if let settings = activeSettings {
                Group {
                    if settings.hasCompletedOnboarding {
                        MainTabView(settings: settings)
                    } else {
                        OnboardingView(settings: settings)
                    }
                }
                .preferredColorScheme(settings.theme.colorScheme)
            } else {
                ProgressView()
                    .onAppear {
                        ensureSettingsExist()
                    }
            }

            if showSplash {
                SplashView()
                    .transition(.opacity)
                    .zIndex(10)
            }
        }
        .task {
            ensureSettingsExist()
            let delay: UInt64 = reduceMotion ? 450_000_000 : 1_150_000_000
            try? await Task.sleep(nanoseconds: delay)
            withAnimation(.easeOut(duration: 0.35)) {
                showSplash = false
            }
        }
    }

    @MainActor
    private func ensureSettingsExist() {
        if settingsList.isEmpty {
            let defaultSettings = UserSettings()
            modelContext.insert(defaultSettings)
            try? modelContext.save()
        }
    }
}
