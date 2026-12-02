# SpendWise – Native iOS Personal Expense Tracker

SpendWise is an iPhone-exclusive native iOS application built with **Swift**, **SwiftUI**, **SwiftData**, **Swift Charts**, and **UserNotifications**.

## Requirements

- **macOS** with **Xcode 15.0 or later** (Xcode 16 recommended)
- **iOS 17.0+** deployment target (iPhone Simulator or physical iPhone)

## How to Open, Build, and Run in Xcode

1. Copy or clone the `/SpendWise` folder onto a Mac running Xcode.
2. Open `/SpendWise/SpendWise.xcodeproj` in **Xcode**.
3. Select the **SpendWise** scheme in the Xcode toolbar.
4. Choose an iPhone Simulator (for example, **iPhone 16** or **iPhone 15 Pro**) or connect a physical iPhone.
5. *(For physical iPhone only)*: Select the **SpendWise** target → **Signing & Capabilities** → choose your Apple Developer **Team** and set a unique **Bundle Identifier** (e.g., `com.yourname.SpendWise`).
6. Press **⌘R** (Product → Run) to build and launch SpendWise.
7. Press **⌘U** (Product → Test) to execute `SpendWiseTests/FinancialCalculatorTests.swift`.

## Project Structure

```
SpendWise/
├── SpendWise.xcodeproj/
│   └── project.pbxproj
├── SpendWise/
│   ├── Info.plist
│   ├── Assets.xcassets/
│   │   ├── AccentColor.colorset/
│   │   └── AppIcon.appiconset/
│   │       ├── Contents.json
│   │       └── AppIcon-1024.png
│   ├── Models/
│   │   ├── Enums.swift
│   │   ├── Transaction.swift
│   │   ├── Budget.swift
│   │   ├── SavingsGoal.swift
│   │   └── UserSettings.swift
│   ├── Theme/
│   │   └── SpendWiseTheme.swift
│   ├── Utilities/
│   │   ├── CurrencyFormatter.swift
│   │   └── DateHelpers.swift
│   ├── Services/
│   │   ├── FinancialCalculator.swift
│   │   ├── NotificationManager.swift
│   │   ├── ExportService.swift
│   │   └── DemoDataService.swift
│   └── Views/
│       ├── Components/
│       │   ├── CategoryIconView.swift
│       │   ├── MonthSelectorBar.swift
│       │   └── TransactionRowView.swift
│       ├── Root/
│       │   ├── SpendWiseApp.swift
│       │   ├── RootView.swift
│       │   ├── SplashView.swift
│       │   ├── OnboardingView.swift
│       │   └── MainTabView.swift
│       ├── Home/
│       │   └── HomeView.swift
│       ├── Transactions/
│       │   ├── TransactionsView.swift
│       │   ├── TransactionFormView.swift
│       │   └── TransactionDetailView.swift
│       ├── Analytics/
│       │   └── AnalyticsView.swift
│       ├── Budgets/
│       │   ├── BudgetsView.swift
│       │   ├── BudgetFormView.swift
│       │   └── SavingsGoalFormView.swift
│       └── Profile/
│           ├── ProfileView.swift
│           ├── ExportReportView.swift
│           └── AboutView.swift
└── SpendWiseTests/
    └── FinancialCalculatorTests.swift
```

## App Icon Concept

The generated `AppIcon-1024.png` combines a **Deep Navy (`#14213D`)** background with a layered **Royal Blue (`#2563EB`)** accent card and **Soft White (`#F8FAFC`)** wallet shell. Inside the foreground shell sit three ascending rounded bars in Navy, Royal Blue, and **Emerald Green (`#16A34A`)** representing balanced spending and steady savings growth.
