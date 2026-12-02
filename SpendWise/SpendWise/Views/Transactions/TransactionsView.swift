import SwiftUI
import SwiftData

enum TransactionDateFilter: String, CaseIterable, Identifiable {
    case all = "All Dates"
    case selectedMonth = "Selected Month"
    case last30Days = "Last 30 Days"
    case customRange = "Custom Range"

    var id: String { rawValue }
}

struct TransactionsView: View {
    @Environment(\.modelContext) private var modelContext
    @Environment(\.colorScheme) private var colorScheme
    @Query(sort: \Transaction.date, order: .reverse) private var transactions: [Transaction]

    @Bindable var settings: UserSettings
    @Binding var selectedMonth: Date

    @State private var searchText: String = ""
    @State private var selectedTypeFilter: TransactionType? = nil
    @State private var selectedCategoryFilter: TransactionCategory? = nil
    @State private var dateFilter: TransactionDateFilter = .all
    @State private var customStartDate: Date = DateHelpers.addingMonths(-1, to: Date())
    @State private var customEndDate: Date = Date()
    @State private var sortOrder: TransactionSortOrder = .newestFirst

    @State private var showAddTransaction = false
    @State private var selectedTransaction: Transaction?
    @State private var transactionPendingDelete: Transaction?

    private var filteredTransactions: [Transaction] {
        var result = transactions

        if !searchText.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty {
            let query = searchText.trimmingCharacters(in: .whitespacesAndNewlines).lowercased()
            result = result.filter {
                $0.title.lowercased().contains(query) ||
                $0.note.lowercased().contains(query) ||
                $0.category.displayName.lowercased().contains(query)
            }
        }

        if let typeFilter = selectedTypeFilter {
            result = result.filter { $0.type == typeFilter }
        }

        if let categoryFilter = selectedCategoryFilter {
            result = result.filter { $0.category == categoryFilter }
        }

        switch dateFilter {
        case .all:
            break
        case .selectedMonth:
            result = result.filter { DateHelpers.isSameMonth($0.date, selectedMonth) }
        case .last30Days:
            if let threshold = Calendar.current.date(byAdding: .day, value: -30, to: Date()) {
                result = result.filter { $0.date >= threshold }
            }
        case .customRange:
            let start = Calendar.current.startOfDay(for: min(customStartDate, customEndDate))
            let end = Calendar.current.date(bySettingHour: 23, minute: 59, second: 59, of: max(customStartDate, customEndDate)) ?? customEndDate
            result = result.filter { $0.date >= start && $0.date <= end }
        }

        switch sortOrder {
        case .newestFirst:
            result.sort { $0.date > $1.date }
        case .oldestFirst:
            result.sort { $0.date < $1.date }
        case .highestAmount:
            result.sort { $0.amount > $1.amount }
        case .lowestAmount:
            result.sort { $0.amount < $1.amount }
        }

        return result
    }

    private var hasActiveFilters: Bool {
        selectedTypeFilter != nil || selectedCategoryFilter != nil || dateFilter != .all || !searchText.isEmpty
    }

    var body: some View {
        NavigationStack {
            ZStack {
                SpendWiseTheme.background(for: colorScheme)
                    .ignoresSafeArea()

                VStack(spacing: 0) {
                    filterToolbar

                    if dateFilter == .selectedMonth {
                        MonthSelectorBar(selectedMonth: $selectedMonth)
                            .padding(.horizontal, 16)
                            .padding(.bottom, 8)
                    } else if dateFilter == .customRange {
                        customDateRangeBar
                            .padding(.horizontal, 16)
                            .padding(.bottom, 8)
                    }

                    if filteredTransactions.isEmpty {
                        emptyStateView
                    } else {
                        List {
                            Section {
                                ForEach(filteredTransactions) { tx in
                                    Button {
                                        selectedTransaction = tx
                                    } label: {
                                        TransactionRowView(transaction: tx, currency: settings.currency)
                                    }
                                    .buttonStyle(.plain)
                                    .swipeActions(edge: .trailing, allowsFullSwipe: false) {
                                        Button(role: .destructive) {
                                            transactionPendingDelete = tx
                                        } label: {
                                            Label("Delete", systemImage: "trash")
                                        }
                                    }
                                }
                            } header: {
                                HStack {
                                    Text("\(filteredTransactions.count) Transaction\(filteredTransactions.count == 1 ? "" : "s")")
                                    Spacer()
                                    if hasActiveFilters {
                                        Button("Reset Filters") {
                                            resetFilters()
                                        }
                                        .font(.caption.weight(.semibold))
                                        .foregroundStyle(SpendWiseTheme.royalBlue)
                                    }
                                }
                            }
                        }
                        .listStyle(.insetGrouped)
                        .scrollContentBackground(.hidden)
                    }
                }
            }
            .navigationTitle("Transactions")
            .searchable(text: $searchText, prompt: "Search by name, note, or category")
            .toolbar {
                ToolbarItem(placement: .topBarTrailing) {
                    Button {
                        showAddTransaction = true
                    } label: {
                        Image(systemName: "plus.circle.fill")
                            .font(.title3)
                            .foregroundStyle(SpendWiseTheme.royalBlue)
                    }
                    .accessibilityLabel("Add Transaction")
                }
            }
            .sheet(isPresented: $showAddTransaction) {
                TransactionFormView(settings: settings, initialType: .expense)
            }
            .sheet(item: $selectedTransaction) { tx in
                TransactionDetailView(transaction: tx, settings: settings)
            }
            .confirmationDialog(
                "Delete Transaction?",
                isPresented: Binding(
                    get: { transactionPendingDelete != nil },
                    set: { if !$0 { transactionPendingDelete = nil } }
                ),
                titleVisibility: .visible
            ) {
                Button("Delete", role: .destructive) {
                    if let tx = transactionPendingDelete {
                        modelContext.delete(tx)
                        try? modelContext.save()
                        transactionPendingDelete = nil
                    }
                }
                Button("Cancel", role: .cancel) {
                    transactionPendingDelete = nil
                }
            } message: {
                Text("This will permanently remove the transaction and recalculate your totals.")
            }
        }
    }

    // MARK: - Filter Bar

    private var filterToolbar: some View {
        ScrollView(.horizontal, showsIndicators: false) {
            HStack(spacing: 8) {
                // Type Filter
                Menu {
                    Button("All Types") { selectedTypeFilter = nil }
                    Divider()
                    ForEach(TransactionType.allCases) { type in
                        Button {
                            selectedTypeFilter = type
                            if let cat = selectedCategoryFilter, cat.type != type {
                                selectedCategoryFilter = nil
                            }
                        } label: {
                            if selectedTypeFilter == type {
                                Label(type.displayName, systemImage: "checkmark")
                            } else {
                                Text(type.displayName)
                            }
                        }
                    }
                } label: {
                    filterChipLabel(
                        title: selectedTypeFilter?.displayName ?? "Type: All",
                        isActive: selectedTypeFilter != nil,
                        icon: "line.3.horizontal.decrease.circle"
                    )
                }

                // Category Filter
                Menu {
                    Button("All Categories") { selectedCategoryFilter = nil }
                    Divider()
                    Section("Expenses") {
                        ForEach(TransactionCategory.expenseCategories) { cat in
                            Button {
                                selectedCategoryFilter = cat
                            } label: {
                                Label(cat.displayName, systemImage: selectedCategoryFilter == cat ? "checkmark" : cat.iconName)
                            }
                        }
                    }
                    Section("Income") {
                        ForEach(TransactionCategory.incomeCategories) { cat in
                            Button {
                                selectedCategoryFilter = cat
                            } label: {
                                Label(cat.displayName, systemImage: selectedCategoryFilter == cat ? "checkmark" : cat.iconName)
                            }
                        }
                    }
                } label: {
                    filterChipLabel(
                        title: selectedCategoryFilter?.displayName ?? "Category",
                        isActive: selectedCategoryFilter != nil,
                        icon: "tag"
                    )
                }

                // Date Filter
                Menu {
                    ForEach(TransactionDateFilter.allCases) { option in
                        Button {
                            dateFilter = option
                        } label: {
                            if dateFilter == option {
                                Label(option.rawValue, systemImage: "checkmark")
                            } else {
                                Text(option.rawValue)
                            }
                        }
                    }
                } label: {
                    filterChipLabel(
                        title: dateFilter == .all ? "Date: All" : dateFilter.rawValue,
                        isActive: dateFilter != .all,
                        icon: "calendar"
                    )
                }

                // Sort Order
                Menu {
                    ForEach(TransactionSortOrder.allCases) { order in
                        Button {
                            sortOrder = order
                        } label: {
                            if sortOrder == order {
                                Label(order.displayName, systemImage: "checkmark")
                            } else {
                                Text(order.displayName)
                            }
                        }
                    }
                } label: {
                    filterChipLabel(
                        title: sortOrder.displayName,
                        isActive: sortOrder != .newestFirst,
                        icon: "arrow.up.arrow.down"
                    )
                }
            }
            .padding(.horizontal, 16)
            .padding(.vertical, 10)
        }
    }

    private func filterChipLabel(title: String, isActive: Bool, icon: String) -> some View {
        HStack(spacing: 5) {
            Image(systemName: icon)
                .font(.caption.weight(.semibold))
            Text(title)
                .font(.caption.weight(.semibold))
        }
        .padding(.horizontal, 12)
        .padding(.vertical, 7)
        .foregroundStyle(isActive ? .white : SpendWiseTheme.primaryText(for: colorScheme))
        .background(
            RoundedRectangle(cornerRadius: 10, style: .continuous)
                .fill(isActive ? SpendWiseTheme.royalBlue : SpendWiseTheme.cardSurface(for: colorScheme))
                .overlay(
                    RoundedRectangle(cornerRadius: 10, style: .continuous)
                        .stroke(isActive ? SpendWiseTheme.royalBlue : SpendWiseTheme.cardBorder(for: colorScheme), lineWidth: 1)
                )
        )
    }

    private var customDateRangeBar: some View {
        HStack(spacing: 12) {
            DatePicker("From", selection: $customStartDate, displayedComponents: .date)
                .labelsHidden()
            Text("to")
                .font(.caption)
                .foregroundStyle(SpendWiseTheme.secondaryText(for: colorScheme))
            DatePicker("To", selection: $customEndDate, displayedComponents: .date)
                .labelsHidden()
            Spacer()
        }
        .padding(10)
        .spendWiseCard(padding: 10)
    }

    private var emptyStateView: some View {
        ContentUnavailableView {
            Label(
                hasActiveFilters ? "No Matching Transactions" : "No Transactions Recorded",
                systemImage: hasActiveFilters ? "magnifyingglass" : "list.bullet.rectangle"
            )
        } description: {
            Text(
                hasActiveFilters
                    ? "Try adjusting your search query or filters."
                    : "Tap the + button to add your first income or expense."
            )
        } actions: {
            if hasActiveFilters {
                Button("Reset Filters") {
                    resetFilters()
                }
                .buttonStyle(.borderedProminent)
            } else {
                Button("Add Transaction") {
                    showAddTransaction = true
                }
                .buttonStyle(.borderedProminent)
            }
        }
        .frame(maxHeight: .infinity)
    }

    private func resetFilters() {
        searchText = ""
        selectedTypeFilter = nil
        selectedCategoryFilter = nil
        dateFilter = .all
        sortOrder = .newestFirst
    }
}
