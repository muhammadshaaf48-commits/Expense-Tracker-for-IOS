import Foundation

enum CurrencyFormatter {
    private static func numberFormatter(minimumFractionDigits: Int = 2, maximumFractionDigits: Int = 2) -> NumberFormatter {
        let formatter = NumberFormatter()
        formatter.numberStyle = .decimal
        formatter.minimumFractionDigits = minimumFractionDigits
        formatter.maximumFractionDigits = maximumFractionDigits
        formatter.groupingSeparator = ","
        formatter.decimalSeparator = "."
        return formatter
    }

    /// Formats a Decimal amount using ONLY the selected currency symbol and formatting.
    /// Does NOT perform any foreign exchange conversion.
    static func format(
        _ amount: Decimal,
        currency: CurrencyOption,
        showSign: Bool = false,
        explicitType: TransactionType? = nil,
        compact: Bool = false
    ) -> String {
        let doubleValue = NSDecimalNumber(decimal: amount).doubleValue
        let absValue = abs(doubleValue)

        let sign: String
        if let type = explicitType {
            sign = type.signPrefix
        } else if showSign {
            if doubleValue > 0 { sign = "+" }
            else if doubleValue < 0 { sign = "-" }
            else { sign = "" }
        } else {
            sign = doubleValue < 0 ? "-" : ""
        }

        let formattedNumber: String
        if compact && absValue >= 1_000_000 {
            formattedNumber = String(format: "%.1fM", absValue / 1_000_000)
        } else if compact && absValue >= 1_000 {
            formattedNumber = String(format: "%.1fK", absValue / 1_000)
        } else {
            let nf = numberFormatter()
            formattedNumber = nf.string(from: NSNumber(value: absValue)) ?? String(format: "%.2f", absValue)
        }

        let spacer = currency.needsSpaceAfterSymbol ? " " : ""
        return "\(sign)\(currency.symbol)\(spacer)\(formattedNumber)"
    }

    static func parseDecimal(_ input: String) -> Decimal? {
        let cleaned = input
            .trimmingCharacters(in: .whitespacesAndNewlines)
            .replacingOccurrences(of: ",", with: "")
        guard !cleaned.isEmpty else { return nil }
        return Decimal(string: cleaned, locale: Locale(identifier: "en_US_POSIX"))
    }

    static func editableString(from amount: Decimal) -> String {
        let number = NSDecimalNumber(decimal: amount)
        let formatter = NumberFormatter()
        formatter.numberStyle = .decimal
        formatter.usesGroupingSeparator = false
        formatter.minimumFractionDigits = 0
        formatter.maximumFractionDigits = 2
        return formatter.string(from: number) ?? "\(amount)"
    }
}
