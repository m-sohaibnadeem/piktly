import SwiftUI

/// Icon styles. Duotone is drawn by `PiktlyDuotoneImage`.
public enum PiktlyStyle: String, CaseIterable, Sendable {
    case thin = "Thin"
    case light = "Light"
    case line = "Line"
    case bold = "Bold"
    case solid = "Solid"
}

extension Image {
    /// `Image(piktly: .bell, style: .solid)` — template image, tinted with `foregroundStyle`.
    public init(piktly icon: PiktlyIcon, style: PiktlyStyle = .line) {
        self.init("\(style.rawValue)/\(icon.rawValue)", bundle: .module)
    }
}

/// Two-tone icon: primary layer over a translucent secondary layer.
public struct PiktlyDuotoneImage: View {
    private let icon: PiktlyIcon
    private let primary: Color
    private let secondary: Color?
    private let secondaryOpacity: Double

    public init(_ icon: PiktlyIcon, primary: Color = .primary, secondary: Color? = nil, secondaryOpacity: Double = 0.4) {
        self.icon = icon
        self.primary = primary
        self.secondary = secondary
        self.secondaryOpacity = secondaryOpacity
    }

    public var body: some View {
        ZStack {
            Image("DuotoneSecondary/\(icon.rawValue)", bundle: .module)
                .resizable()
                .scaledToFit()
                .foregroundStyle((secondary ?? primary).opacity(secondaryOpacity))
            Image("DuotonePrimary/\(icon.rawValue)", bundle: .module)
                .resizable()
                .scaledToFit()
                .foregroundStyle(primary)
        }
        .accessibilityHidden(true)
    }
}

/// Micro-animations matching the web presets.
public enum PiktlyMotion: Sendable {
    case pop, bounce, wiggle, tilt, shake, spin
}

extension View {
    /// Plays `motion` each time `trigger` changes.
    public func piktlyMotion<V: Equatable>(_ motion: PiktlyMotion, trigger: V) -> some View {
        modifier(PiktlyMotionModifier(motion: motion, trigger: trigger))
    }
}

struct PiktlyMotionModifier<V: Equatable>: ViewModifier {
    let motion: PiktlyMotion
    let trigger: V
    @State private var active = false
    @State private var turns = 0.0
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    func body(content: Content) -> some View {
        content
            .scaleEffect(active && motion == .pop ? 1.2 : 1)
            .offset(x: active && motion == .shake ? 3 : 0, y: active && motion == .bounce ? -4 : 0)
            .rotationEffect(.degrees(active ? angle : 0), anchor: motion == .wiggle ? .top : .center)
            .rotationEffect(.degrees(turns * 360))
            .onChange(of: trigger) {
                guard !reduceMotion else { return }
                if motion == .spin {
                    withAnimation(.spring(duration: 0.8, bounce: 0.25)) { turns += 1 }
                    return
                }
                withAnimation(.spring(duration: 0.2, bounce: 0.5)) { active = true }
                Task { @MainActor in
                    try? await Task.sleep(for: .milliseconds(200))
                    withAnimation(.spring(duration: 0.45, bounce: 0.55)) { active = false }
                }
            }
    }

    private var angle: Double {
        switch motion {
        case .wiggle: return 14
        case .tilt: return -16
        default: return 0
        }
    }
}
