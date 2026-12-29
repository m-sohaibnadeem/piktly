# piktly (Flutter)

```dart
import 'package:piktly/piktly.dart';

Icon(PiktlyIcons.home)                       // Line
Icon(PiktlyIconsThin.bell, size: 48)          // Thin (also PiktlyIconsLight)
Icon(PiktlyIconsBold.bell, size: 28)          // Bold
Icon(PiktlyIconsSolid.heart, color: Colors.pink)
Icon(PiktlyIconsSharp.home)                  // Sharp (also PiktlyIconsSharpSolid)
PiktlyDuotoneIcon(PiktlyIconsBulk.bell)          // Bulk (also PiktlyIconsTwotone)
PiktlyDuotoneIcon(PiktlyIconsDuotone.rocket, color: indigo, secondaryColor: violet)
PiktlyAnimated(motion: PiktlyMotion.wiggle, child: Icon(PiktlyIcons.bell))   // plays on hover / tap
```

Icons are `const IconData`, so Flutter's icon tree-shaking keeps only the glyphs you use in release builds.
