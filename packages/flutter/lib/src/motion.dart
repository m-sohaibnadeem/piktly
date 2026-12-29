import 'dart:math' as math;
import 'package:flutter/widgets.dart';

/// Micro-animations matching the web presets.
enum PiktlyMotion { pop, beat, wiggle, shake, bounce, tilt, spin, nudgeRight, nudgeUp }

/// Plays [motion] on its [child] whenever [trigger] changes, on tap, or on hover.
class PiktlyAnimated extends StatefulWidget {
  const PiktlyAnimated({
    super.key,
    required this.child,
    this.motion = PiktlyMotion.pop,
    this.trigger,
    this.onHover = true,
    this.onTap = true,
    this.loop = false,
    this.duration = const Duration(milliseconds: 700),
  });

  final Widget child;
  final PiktlyMotion motion;
  final Object? trigger;
  final bool onHover;
  final bool onTap;
  final bool loop;
  final Duration duration;

  @override
  State<PiktlyAnimated> createState() => _PiktlyAnimatedState();
}

class _PiktlyAnimatedState extends State<PiktlyAnimated> with SingleTickerProviderStateMixin {
  late final AnimationController _c = AnimationController(vsync: this, duration: widget.duration);

  @override
  void initState() {
    super.initState();
    if (widget.loop) _c.repeat();
  }

  @override
  void didUpdateWidget(PiktlyAnimated old) {
    super.didUpdateWidget(old);
    if (old.trigger != widget.trigger) play();
    if (widget.loop && !_c.isAnimating) _c.repeat();
    if (!widget.loop && old.loop) _c.stop();
  }

  void play() {
    if (MediaQuery.maybeDisableAnimationsOf(context) ?? false) return;
    _c.forward(from: 0);
  }

  @override
  void dispose() {
    _c.dispose();
    super.dispose();
  }

  // Damped spring curve: 0 → overshoot → settle at 0.
  double _wave(double t, {double cycles = 1.5}) => math.sin(t * math.pi * 2 * cycles) * (1 - t);

  @override
  Widget build(BuildContext context) {
    Widget result = AnimatedBuilder(
      animation: _c,
      child: widget.child,
      builder: (context, child) {
        final t = _c.value;
        return switch (widget.motion) {
          PiktlyMotion.pop => Transform.scale(scale: 1 + 0.2 * math.sin(t * math.pi) * (1 - t * 0.6), child: child),
          PiktlyMotion.beat => Transform.scale(scale: 1 + 0.16 * math.sin(t * math.pi * 2).abs() * (1 - t), child: child),
          PiktlyMotion.wiggle => Transform.rotate(angle: 0.25 * _wave(t, cycles: 2), alignment: Alignment.topCenter, child: child),
          PiktlyMotion.shake => Transform.translate(offset: Offset(3 * _wave(t, cycles: 3), 0), child: child),
          PiktlyMotion.bounce => Transform.translate(offset: Offset(0, -6 * math.sin(t * math.pi).abs() * (1 - t)), child: child),
          PiktlyMotion.tilt => Transform.rotate(angle: -0.28 * math.sin(t * math.pi), child: child),
          PiktlyMotion.spin => Transform.rotate(angle: Curves.easeInOutCubic.transform(t) * math.pi * 2, child: child),
          PiktlyMotion.nudgeRight => Transform.translate(offset: Offset(5 * math.sin(t * math.pi), 0), child: child),
          PiktlyMotion.nudgeUp => Transform.translate(offset: Offset(0, -5 * math.sin(t * math.pi)), child: child),
        };
      },
    );
    if (widget.onTap) result = GestureDetector(onTap: play, behavior: HitTestBehavior.translucent, child: result);
    if (widget.onHover) result = MouseRegion(onEnter: (_) => play(), child: result);
    return result;
  }
}
