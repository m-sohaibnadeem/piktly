# Piktly (SwiftUI)

Add the package: **File → Add Package Dependencies…** → `https://github.com/m-sohaibnadeem/piktly`.

```swift
import Piktly

Image(piktly: .home)                                  // Line
Image(piktly: .bell, style: .solid).foregroundStyle(.pink)
PiktlyDuotoneImage(.rocket, primary: .indigo, secondary: .purple).frame(width: 32, height: 32)
Image(piktly: .heart).piktlyMotion(.pop, trigger: liked)  // micro-animation
```

Icons ship as vector template images in an asset catalog, so they scale crisply and follow `foregroundStyle`. SwiftUI has the six core styles: Thin, Light, Line, Bold, Solid and Duotone. An asset catalog ships whole in every app, so Sharp, Sharp Solid, Two-tone and Bulk are left out to keep yours small.
