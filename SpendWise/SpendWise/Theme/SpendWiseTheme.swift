import SwiftUI

// MARK: - SpendWise Design System

enum SpendWiseTheme {
    // Brand & Semantic Palette
    static let primaryNavy = Color(hex: "14213D")
    static let royalBlue = Color(hex: "2563EB")
    static let lightBackground = Color(hex: "F8FAFC")
    static let darkBackground = Color(hex: "101827")
    static let emeraldSuccess = Color(hex: "16A34A")
    static let coralExpense = Color(hex: "EF4444")
    static let amberWarning = Color(hex: "D97706")

    // Surfaces
    static func background(for colorScheme: ColorScheme) -> Color {
        colorScheme == .dark ? darkBackground : lightBackground
    }

    static func cardSurface(for colorScheme: ColorScheme) -> Color {
        colorScheme == .dark ? Color(hex: "192234") : Color.white
    }

    static func secondarySurface(for colorScheme: ColorScheme) -> Color {
        colorScheme == .dark ? Color(hex: "222E44") : Color(hex: "F1F5F9")
    }

    static func cardBorder(for colorScheme: ColorScheme) -> Color {
        colorScheme == .dark ? Color.white.opacity(0.08) : Color(hex: "E2E8F0").opacity(0.8)
    }

    static func primaryText(for colorScheme: ColorScheme) -> Color {
        colorScheme == .dark ? Color(hex: "F8FAFC") : primaryNavy
    }

    static func secondaryText(for colorScheme: ColorScheme) -> Color {
        colorScheme == .dark ? Color(hex: "94A3B8") : Color(hex: "64748B")
    }

    // Layout Constants
    static let cardCornerRadius: CGFloat = 18
    static let innerCornerRadius: CGFloat = 12
    static let horizontalPadding: CGFloat = 16
    static let sectionSpacing: CGFloat = 20
}

// MARK: - Color Hex Extension

extension Color {
    init(hex: String) {
        let cleaned = hex.trimmingCharacters(in: CharacterSet.alphanumerics.inverted)
        var int: UInt64 = 0
        Scanner(string: cleaned).scanHexInt64(&int)
        let a, r, g, b: UInt64
        switch cleaned.count {
        case 3:
            (a, r, g, b) = (255, (int >> 8) * 17, (int >> 4 & 0xF) * 17, (int & 0xF) * 17)
        case 6:
            (a, r, g, b) = (255, int >> 16, int >> 8 & 0xFF, int & 0xFF)
        case 8:
            (a, r, g, b) = (int >> 24, int >> 16 & 0xFF, int >> 8 & 0xFF, int & 0xFF)
        default:
            (a, r, g, b) = (255, 20, 33, 61)
        }
        self.init(
            .sRGB,
            red: Double(r) / 255,
            green: Double(g) / 255,
            blue: Double(b) / 255,
            opacity: Double(a) / 255
        )
    }
}

// MARK: - Card Container ViewModifier

struct SpendWiseCardModifier: ViewModifier {
    @Environment(\.colorScheme) private var colorScheme
    var padding: CGFloat = 16

    func body(content: Content) -> some View {
        content
            .padding(padding)
            .background(
                RoundedRectangle(cornerRadius: SpendWiseTheme.cardCornerRadius, style: .continuous)
                    .fill(SpendWiseTheme.cardSurface(for: colorScheme))
                    .shadow(
                        color: colorScheme == .dark
                            ? Color.black.opacity(0.28)
                            : Color(hex: "0F172A").opacity(0.05),
                        radius: colorScheme == .dark ? 8 : 12,
                        x: 0,
                        y: 4
                    )
            )
            .overlay(
                RoundedRectangle(cornerRadius: SpendWiseTheme.cardCornerRadius, style: .continuous)
                    .stroke(SpendWiseTheme.cardBorder(for: colorScheme), lineWidth: 1)
            )
    }
}

extension View {
    func spendWiseCard(padding: CGFloat = 16) -> some View {
        modifier(SpendWiseCardModifier(padding: padding))
    }
}
