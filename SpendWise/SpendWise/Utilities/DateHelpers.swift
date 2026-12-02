import Foundation

enum DateHelpers {
    private static let monthIdFormatter: DateFormatter = {
        let f = DateFormatter()
        f.calendar = Calendar(identifier: .gregorian)
        f.locale = Locale(identifier: "en_US_POSIX")
        f.dateFormat = "yyyy-MM"
        return f
    }()

    private static let monthYearDisplayFormatter: DateFormatter = {
        let f = DateFormatter()
        f.dateFormat = "MMMM yyyy"
        return f
    }()

    private static let shortMonthFormatter: DateFormatter = {
        let f = DateFormatter()
        f.dateFormat = "MMM"
        return f
    }()

    private static let readableDateFormatter: DateFormatter = {
        let f = DateFormatter()
        f.dateStyle = .medium
        f.timeStyle = .none
        return f
    }()

    private static let readableDateTimeFormatter: DateFormatter = {
        let f = DateFormatter()
        f.dateStyle = .medium
        f.timeStyle = .short
        return f
    }()

    static func startOfMonth(for date: Date, calendar: Calendar = .current) -> Date {
        let components = calendar.dateComponents([.year, .month], from: date)
        return calendar.date(from: components) ?? date
    }

    static func endOfMonth(for date: Date, calendar: Calendar = .current) -> Date {
        let start = startOfMonth(for: date, calendar: calendar)
        guard let nextMonth = calendar.date(byAdding: .month, value: 1, to: start),
              let end = calendar.date(byAdding: .second, value: -1, to: nextMonth) else {
            return date
        }
        return end
    }

    static func addingMonths(_ offset: Int, to date: Date, calendar: Calendar = .current) -> Date {
        let base = startOfMonth(for: date, calendar: calendar)
        return calendar.date(byAdding: .month, value: offset, to: base) ?? base
    }

    static func isSameMonth(_ lhs: Date, _ rhs: Date, calendar: Calendar = .current) -> Bool {
        let c1 = calendar.dateComponents([.year, .month], from: lhs)
        let c2 = calendar.dateComponents([.year, .month], from: rhs)
        return c1.year == c2.year && c1.month == c2.month
    }

    static func monthIdentifier(for date: Date) -> String {
        monthIdFormatter.string(from: startOfMonth(for: date))
    }

    static func date(fromMonthIdentifier id: String) -> Date? {
        monthIdFormatter.date(from: id)
    }

    static func monthYearTitle(for date: Date) -> String {
        monthYearDisplayFormatter.string(from: date)
    }

    static func shortMonthTitle(for date: Date) -> String {
        shortMonthFormatter.string(from: date)
    }

    static func readableDate(_ date: Date) -> String {
        let calendar = Calendar.current
        if calendar.isDateInToday(date) {
            return "Today"
        } else if calendar.isDateInYesterday(date) {
            return "Yesterday"
        }
        return readableDateFormatter.string(from: date)
    }

    static func fullReadableDate(_ date: Date) -> String {
        readableDateFormatter.string(from: date)
    }

    static func readableDateTime(_ date: Date) -> String {
        readableDateTimeFormatter.string(from: date)
    }

    static func daysInMonth(for date: Date, calendar: Calendar = .current) -> Int {
        calendar.range(of: .day, in: .month, for: date)?.count ?? 30
    }

    static func elapsedDaysInMonth(for date: Date, referenceDate: Date = Date(), calendar: Calendar = .current) -> Int {
        let total = daysInMonth(for: date, calendar: calendar)
        if isSameMonth(date, referenceDate, calendar: calendar) {
            let day = calendar.component(.day, from: referenceDate)
            return max(1, min(day, total))
        }
        return max(1, total)
    }
}
