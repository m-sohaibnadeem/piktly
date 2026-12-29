import 'package:flutter/widgets.dart';

/// A pair of glyphs: [primary] is drawn over [secondary].
@immutable
class PiktlyDuotoneIconData {
  const PiktlyDuotoneIconData(this.primary, this.secondary);
  final IconData primary;
  final IconData secondary;
}

/// An icon in two layers, for Duotone, Two-tone and Bulk. The secondary layer defaults to the primary colour at 40%.
class PiktlyDuotoneIcon extends StatelessWidget {
  const PiktlyDuotoneIcon(
    this.icon, {
    super.key,
    this.size,
    this.color,
    this.secondaryColor,
    this.secondaryOpacity = 0.4,
    this.swap = false,
    this.semanticLabel,
  });

  final PiktlyDuotoneIconData icon;
  final double? size;
  final Color? color;
  final Color? secondaryColor;
  final double secondaryOpacity;
  final bool swap;
  final String? semanticLabel;

  @override
  Widget build(BuildContext context) {
    final theme = IconTheme.of(context);
    final base = color ?? theme.color ?? const Color(0xFF000000);
    final second = secondaryColor ?? base;
    final s = size ?? theme.size ?? 24;
    final primaryOpacity = swap ? secondaryOpacity : 1.0;
    final secondOpacity = swap ? 1.0 : secondaryOpacity;
    return Semantics(
      label: semanticLabel,
      child: ExcludeSemantics(
        child: SizedBox.square(
          dimension: s,
          child: Stack(
            alignment: Alignment.center,
            children: [
              Icon(icon.secondary, size: s, color: second.withValues(alpha: second.a * secondOpacity)),
              Icon(icon.primary, size: s, color: base.withValues(alpha: base.a * primaryOpacity)),
            ],
          ),
        ),
      ),
    );
  }
}
