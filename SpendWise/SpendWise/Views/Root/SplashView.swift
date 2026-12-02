import SwiftUI

struct SplashView: View {
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @State private var scale: CGFloat = 0.9
    @State private var opacity: Double = 0.0

    var body: some View {
        ZStack {
            SpendWiseTheme.primaryNavy
                .ignoresSafeArea()

            VStack(spacing: 16) {
                ZStack {
                    RoundedRectangle(cornerRadius: 24, style: .continuous)
                        .fill(SpendWiseTheme.royalBlue.opacity(0.2))
                        .frame(width: 92, height: 92)

                    RoundedRectangle(cornerRadius: 20, style: .continuous)
                        .fill(
                            LinearGradient(
                                colors: [SpendWiseTheme.royalBlue, Color(hex: "1D4ED8")],
                                startPoint: .topLeading,
                                endPoint: .bottomTrailing
                            )
                        )
                        .frame(width: 76, height: 76)
                        .shadow(color: Color.black.opacity(0.25), radius: 12, x: 0, y: 6)

                    Image(systemName: "wallet.pass.fill")
                        .font(.system(size: 34, weight: .semibold))
                        .foregroundStyle(.white)
                }

                VStack(spacing: 4) {
                    Text("SpendWise")
                        .font(.title.weight(.bold))
                        .foregroundStyle(.white)

                    Text("Smart Personal Finance")
                        .font(.subheadline)
                        .foregroundStyle(Color.white.opacity(0.72))
                }
            }
            .scaleEffect(reduceMotion ? 1.0 : scale)
            .opacity(opacity)
            .onAppear {
                withAnimation(.easeOut(duration: 0.45)) {
                    scale = 1.0
                    opacity = 1.0
                }
            }
        }
        .accessibilityElement(children: .combine)
        .accessibilityLabel("SpendWise")
    }
}
