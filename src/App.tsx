/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export default function App() {
  return (
    <main className="min-h-screen bg-slate-50 text-slate-900 flex items-center justify-center p-6">
      <div className="max-w-xl w-full bg-white border border-slate-200 rounded-2xl p-8 shadow-sm space-y-4">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-slate-900 text-white text-xs font-semibold tracking-wide uppercase">
          iOS Native Project (Swift &amp; SwiftUI)
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-950">
          SpendWise Xcode Project Generated
        </h1>
        <p className="text-sm text-slate-600 leading-relaxed">
          SpendWise is built exclusively for iOS (iPhone) using native Swift, SwiftUI, SwiftData,
          and Swift Charts. Because this browser environment cannot compile or run native iOS
          binaries, no web-based app preview is simulated here.
        </p>
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-xs text-slate-700 space-y-1.5 font-mono">
          <div>Project: SpendWise/SpendWise.xcodeproj</div>
          <div>Entry: SpendWise/SpendWise/Views/Root/SpendWiseApp.swift</div>
          <div>Tests: SpendWise/SpendWiseTests/FinancialCalculatorTests.swift</div>
          <div>Guide: SpendWise/README.md</div>
        </div>
      </div>
    </main>
  );
}
