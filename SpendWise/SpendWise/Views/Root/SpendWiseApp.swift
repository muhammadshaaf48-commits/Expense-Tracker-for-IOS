import SwiftUI
import SwiftData

@main
struct SpendWiseApp: App {
    private let sharedModelContainer: ModelContainer?
    private let initializationError: String?

    init() {
        let schema = Schema([
            Transaction.self,
            Budget.self,
            SavingsGoal.self,
            UserSettings.self
        ])
        let configuration = ModelConfiguration(schema: schema, isStoredInMemoryOnly: false)
        do {
            self.sharedModelContainer = try ModelContainer(for: schema, configurations: [configuration])
            self.initializationError = nil
        } catch {
            self.sharedModelContainer = nil
            self.initializationError = error.localizedDescription
        }
    }

    var body: some Scene {
        WindowGroup {
            if let container = sharedModelContainer {
                RootView()
                    .modelContainer(container)
            } else {
                ContentUnavailableView(
                    "Unable to Open Storage",
                    systemImage: "externaldrive.badge.exclamationmark",
                    description: Text(initializationError ?? "Local SwiftData storage could not be initialized.")
                )
            }
        }
    }
}
