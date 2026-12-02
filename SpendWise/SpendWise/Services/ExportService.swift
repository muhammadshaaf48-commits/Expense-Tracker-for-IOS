import Foundation
import UIKit

enum ExportScope: String, CaseIterable, Identifiable {
    case selectedMonth = "Selected Month"
    case allTime = "All Time"

    var id: String { rawValue }
}

enum ExportFormat: String, CaseIterable, Identifiable {
    case csv = "CSV Spreadsheet"
    case pdf = "PDF Financial Report"

    var id: String { rawValue }
}

enum ExportService {

    // MARK: - CSV Export

    static func generateCSV(
        transactions: [Transaction],
        budgets: [Budget],
        goals: [SavingsGoal],
        settings: UserSettings,
        scope: ExportScope,
        selectedMonth: Date
    ) throws -> URL {
        let filteredTransactions = scopeTransactions(transactions, scope: scope, month: selectedMonth)
            .sorted { $0.date > $1.date }

        var lines: [String] = []
        lines.append("SpendWise Financial Report")
        lines.append("Scope,\(csvEscape(scope == .selectedMonth ? DateHelpers.monthYearTitle(for: selectedMonth) : "All Time"))")
        lines.append("Currency,\(settings.currency.displayName)")
        lines.append("Generated,\(csvEscape(DateHelpers.readableDateTime(Date())))")
        lines.append("")

        let totalIncome = FinancialCalculator.totalIncome(transactions: filteredTransactions)
        let totalExpenses = FinancialCalculator.totalExpenses(transactions: filteredTransactions)
        let balance = FinancialCalculator.availableBalance(startingBalance: settings.startingBalance, transactions: transactions)

        lines.append("Summary Metric,Value")
        lines.append("Available Balance,\(csvEscape(CurrencyFormatter.format(balance, currency: settings.currency)))")
        lines.append("Income (\(scope.rawValue)),\(csvEscape(CurrencyFormatter.format(totalIncome, currency: settings.currency)))")
        lines.append("Expenses (\(scope.rawValue)),\(csvEscape(CurrencyFormatter.format(totalExpenses, currency: settings.currency)))")
        lines.append("Net Cash Flow,\(csvEscape(CurrencyFormatter.format(totalIncome - totalExpenses, currency: settings.currency)))")
        lines.append("")

        lines.append("Date,Title,Type,Category,Payment Method,Amount,Notes")
        for tx in filteredTransactions {
            let formattedAmount = CurrencyFormatter.format(tx.amount, currency: settings.currency, explicitType: tx.type)
            let row = [
                csvEscape(DateHelpers.fullReadableDate(tx.date)),
                csvEscape(tx.title),
                csvEscape(tx.type.displayName),
                csvEscape(tx.category.displayName),
                csvEscape(tx.paymentMethod.displayName),
                csvEscape(formattedAmount),
                csvEscape(tx.note)
            ].joined(separator: ",")
            lines.append(row)
        }

        if !budgets.isEmpty {
            lines.append("")
            lines.append("Budgets (Month),Category,Budget Limit,Spent,Remaining,Utilization %")
            for budget in budgets.sorted(by: { $0.monthIdentifier > $1.monthIdentifier }) {
                let status = FinancialCalculator.evaluateBudget(budget, transactions: transactions)
                let row = [
                    csvEscape(budget.monthIdentifier),
                    csvEscape(budget.displayTitle),
                    csvEscape(CurrencyFormatter.format(budget.budgetAmount, currency: settings.currency)),
                    csvEscape(CurrencyFormatter.format(status.spent, currency: settings.currency)),
                    csvEscape(CurrencyFormatter.format(status.remaining, currency: settings.currency)),
                    String(format: "%.1f%%", status.utilizationPercentage)
                ].joined(separator: ",")
                lines.append(row)
            }
        }

        if !goals.isEmpty {
            lines.append("")
            lines.append("Savings Goal,Current Saved,Target Amount,Target Date,Progress %")
            for goal in goals {
                let row = [
                    csvEscape(goal.goalTitle),
                    csvEscape(CurrencyFormatter.format(goal.currentAmount, currency: settings.currency)),
                    csvEscape(CurrencyFormatter.format(goal.targetAmount, currency: settings.currency)),
                    csvEscape(DateHelpers.fullReadableDate(goal.targetDate)),
                    String(format: "%.1f%%", goal.progressPercentage)
                ].joined(separator: ",")
                lines.append(row)
            }
        }

        let fileName = "SpendWise_Report_\(DateHelpers.monthIdentifier(for: selectedMonth)).csv"
        let url = FileManager.default.temporaryDirectory.appendingPathComponent(fileName)
        try lines.joined(separator: "\n").write(to: url, atomically: true, encoding: .utf8)
        return url
    }

    // MARK: - PDF Export

    static func generatePDF(
        transactions: [Transaction],
        budgets: [Budget],
        goals: [SavingsGoal],
        settings: UserSettings,
        scope: ExportScope,
        selectedMonth: Date
    ) throws -> URL {
        let filteredTransactions = scopeTransactions(transactions, scope: scope, month: selectedMonth)
            .sorted { $0.date > $1.date }

        let pageWidth: CGFloat = 612
        let pageHeight: CGFloat = 792
        let margin: CGFloat = 40
        let contentWidth = pageWidth - margin * 2

        let pageRect = CGRect(x: 0, y: 0, width: pageWidth, height: pageHeight)
        let renderer = UIGraphicsPDFRenderer(bounds: pageRect)

        let navyColor = UIColor(red: 20/255, green: 33/255, blue: 61/255, alpha: 1)
        let blueColor = UIColor(red: 37/255, green: 99/255, blue: 235/255, alpha: 1)
        let greenColor = UIColor(red: 22/255, green: 163/255, blue: 74/255, alpha: 1)
        let redColor = UIColor(red: 239/255, green: 68/255, blue: 68/255, alpha: 1)
        let mutedColor = UIColor(red: 100/255, green: 116/255, blue: 139/255, alpha: 1)
        let dividerColor = UIColor(red: 226/255, green: 232/255, blue: 240/255, alpha: 1)

        let totalIncome = FinancialCalculator.totalIncome(transactions: filteredTransactions)
        let totalExpenses = FinancialCalculator.totalExpenses(transactions: filteredTransactions)
        let balance = FinancialCalculator.availableBalance(startingBalance: settings.startingBalance, transactions: transactions)

        let data = renderer.pdfData { context in
            var y: CGFloat = 0

            func beginNewPage() {
                context.beginPage()
                y = margin
            }

            func ensureSpace(_ heightNeeded: CGFloat) {
                if y + heightNeeded > pageHeight - margin {
                    beginNewPage()
                }
            }

            beginNewPage()

            // Header Banner
            let bannerRect = CGRect(x: margin, y: y, width: contentWidth, height: 76)
            let bannerPath = UIBezierPath(roundedRect: bannerRect, cornerRadius: 12)
            navyColor.setFill()
            bannerPath.fill()

            let titleAttrs: [NSAttributedString.Key: Any] = [
                .font: UIFont.systemFont(ofSize: 22, weight: .bold),
                .foregroundColor: UIColor.white
            ]
            let subtitleAttrs: [NSAttributedString.Key: Any] = [
                .font: UIFont.systemFont(ofSize: 11, weight: .regular),
                .foregroundColor: UIColor(white: 1, alpha: 0.8)
            ]

            "SpendWise Financial Report".draw(at: CGPoint(x: margin + 18, y: y + 16), withAttributes: titleAttrs)
            let scopeTitle = scope == .selectedMonth ? DateHelpers.monthYearTitle(for: selectedMonth) : "All Recorded Transactions"
            "Prepared for \(settings.displayNameOrDefault) • \(scopeTitle) • \(DateHelpers.fullReadableDate(Date()))"
                .draw(at: CGPoint(x: margin + 18, y: y + 46), withAttributes: subtitleAttrs)

            y += 94

            // Summary KPI Row
            let boxWidth = (contentWidth - 20) / 3
            let kpis: [(String, String, UIColor)] = [
                ("Available Balance", CurrencyFormatter.format(balance, currency: settings.currency), blueColor),
                ("Total Income", CurrencyFormatter.format(totalIncome, currency: settings.currency), greenColor),
                ("Total Expenses", CurrencyFormatter.format(totalExpenses, currency: settings.currency), redColor)
            ]

            for (idx, kpi) in kpis.enumerated() {
                let bx = margin + CGFloat(idx) * (boxWidth + 10)
                let boxRect = CGRect(x: bx, y: y, width: boxWidth, height: 58)
                let boxPath = UIBezierPath(roundedRect: boxRect, cornerRadius: 10)
                UIColor(red: 248/255, green: 250/255, blue: 252/255, alpha: 1).setFill()
                boxPath.fill()
                dividerColor.setStroke()
                boxPath.lineWidth = 1
                boxPath.stroke()

                kpi.0.draw(
                    at: CGPoint(x: bx + 12, y: y + 10),
                    withAttributes: [.font: UIFont.systemFont(ofSize: 10, weight: .medium), .foregroundColor: mutedColor]
                )
                kpi.1.draw(
                    at: CGPoint(x: bx + 12, y: y + 28),
                    withAttributes: [.font: UIFont.systemFont(ofSize: 15, weight: .bold), .foregroundColor: kpi.2]
                )
            }

            y += 78

            // Transactions Section
            let sectionAttrs: [NSAttributedString.Key: Any] = [
                .font: UIFont.systemFont(ofSize: 14, weight: .semibold),
                .foregroundColor: navyColor
            ]
            "Transactions (\(filteredTransactions.count))".draw(at: CGPoint(x: margin, y: y), withAttributes: sectionAttrs)
            y += 24

            if filteredTransactions.isEmpty {
                "No transactions recorded for this period.".draw(
                    at: CGPoint(x: margin, y: y),
                    withAttributes: [.font: UIFont.systemFont(ofSize: 11), .foregroundColor: mutedColor]
                )
                y += 24
            } else {
                // Table Header
                let headerAttrs: [NSAttributedString.Key: Any] = [
                    .font: UIFont.systemFont(ofSize: 10, weight: .semibold),
                    .foregroundColor: mutedColor
                ]
                "DATE".draw(at: CGPoint(x: margin, y: y), withAttributes: headerAttrs)
                "TITLE".draw(at: CGPoint(x: margin + 85, y: y), withAttributes: headerAttrs)
                "CATEGORY".draw(at: CGPoint(x: margin + 255, y: y), withAttributes: headerAttrs)
                "METHOD".draw(at: CGPoint(x: margin + 365, y: y), withAttributes: headerAttrs)
                "AMOUNT".draw(at: CGPoint(x: margin + 455, y: y), withAttributes: headerAttrs)
                y += 16

                let linePath = UIBezierPath()
                linePath.move(to: CGPoint(x: margin, y: y))
                linePath.addLine(to: CGPoint(x: margin + contentWidth, y: y))
                dividerColor.setStroke()
                linePath.stroke()
                y += 8

                let cellAttrs: [NSAttributedString.Key: Any] = [
                    .font: UIFont.systemFont(ofSize: 10, weight: .regular),
                    .foregroundColor: navyColor
                ]

                for tx in filteredTransactions {
                    ensureSpace(22)
                    DateHelpers.fullReadableDate(tx.date).draw(
                        in: CGRect(x: margin, y: y, width: 80, height: 16),
                        withAttributes: cellAttrs
                    )
                    tx.title.draw(
                        in: CGRect(x: margin + 85, y: y, width: 162, height: 16),
                        withAttributes: cellAttrs
                    )
                    tx.category.displayName.draw(
                        in: CGRect(x: margin + 255, y: y, width: 102, height: 16),
                        withAttributes: cellAttrs
                    )
                    tx.paymentMethod.displayName.draw(
                        in: CGRect(x: margin + 365, y: y, width: 84, height: 16),
                        withAttributes: cellAttrs
                    )
                    let amountColor = tx.type == .income ? greenColor : redColor
                    let amountString = CurrencyFormatter.format(tx.amount, currency: settings.currency, explicitType: tx.type)
                    amountString.draw(
                        in: CGRect(x: margin + 455, y: y, width: 80, height: 16),
                        withAttributes: [.font: UIFont.systemFont(ofSize: 10, weight: .semibold), .foregroundColor: amountColor]
                    )
                    y += 20
                }
            }

            // Budgets Summary
            let relevantBudgets = scope == .selectedMonth
                ? budgets.filter { $0.monthIdentifier == DateHelpers.monthIdentifier(for: selectedMonth) }
                : budgets

            if !relevantBudgets.isEmpty {
                ensureSpace(60)
                y += 14
                "Budgets".draw(at: CGPoint(x: margin, y: y), withAttributes: sectionAttrs)
                y += 22

                for budget in relevantBudgets {
                    ensureSpace(20)
                    let status = FinancialCalculator.evaluateBudget(budget, transactions: transactions)
                    let line = "\(budget.displayTitle) (\(budget.monthIdentifier)) — Spent \(CurrencyFormatter.format(status.spent, currency: settings.currency)) of \(CurrencyFormatter.format(budget.budgetAmount, currency: settings.currency)) (\(String(format: "%.1f%%", status.utilizationPercentage)))"
                    line.draw(
                        at: CGPoint(x: margin, y: y),
                        withAttributes: [.font: UIFont.systemFont(ofSize: 10.5), .foregroundColor: navyColor]
                    )
                    y += 18
                }
            }

            // Savings Goals Summary
            if !goals.isEmpty {
                ensureSpace(60)
                y += 14
                "Savings Goals".draw(at: CGPoint(x: margin, y: y), withAttributes: sectionAttrs)
                y += 22

                for goal in goals {
                    ensureSpace(20)
                    let line = "\(goal.goalTitle) — \(CurrencyFormatter.format(goal.currentAmount, currency: settings.currency)) / \(CurrencyFormatter.format(goal.targetAmount, currency: settings.currency)) (\(String(format: "%.1f%%", goal.progressPercentage)))"
                    line.draw(
                        at: CGPoint(x: margin, y: y),
                        withAttributes: [.font: UIFont.systemFont(ofSize: 10.5), .foregroundColor: navyColor]
                    )
                    y += 18
                }
            }
        }

        let fileName = "SpendWise_Report_\(DateHelpers.monthIdentifier(for: selectedMonth)).pdf"
        let url = FileManager.default.temporaryDirectory.appendingPathComponent(fileName)
        try data.write(to: url, options: .atomic)
        return url
    }

    private static func scopeTransactions(_ transactions: [Transaction], scope: ExportScope, month: Date) -> [Transaction] {
        switch scope {
        case .selectedMonth:
            return FinancialCalculator.transactions(inMonth: month, from: transactions)
        case .allTime:
            return transactions
        }
    }

    private static func csvEscape(_ field: String) -> String {
        let escaped = field.replacingOccurrences(of: "\"", with: "\"\"")
        if escaped.contains(",") || escaped.contains("\"") || escaped.contains("\n") {
            return "\"\(escaped)\""
        }
        return escaped
    }
}
