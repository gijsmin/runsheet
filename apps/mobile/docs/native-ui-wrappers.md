# Mobile native-UI wrapper matrix

Feature code imports platform UI **only** through the wrappers in `src/ui/`.
This is the audit of which native control backs each wrapper on Expo SDK 57, and
where an `@expo/ui` control was considered but not adopted.

## Wrapper backing

| Wrapper (`src/ui/`) | Backing today | Notes |
| --- | --- | --- |
| `text` (`AppText`) | RN `Text` | Per-role `maxFontSizeMultiplier`. |
| `button`, `icon-button` | RN `Pressable` | Themed; 44pt targets. |
| `text-field`, `secure-field`, `search-field` | RN `TextInput` | Keyboard types, show/hide. |
| `date-field` | `@react-native-community/datetimepicker` 9.1.0 | iOS inline calendar, Android system dialog. Value stays TZ-free `YYYY-MM-DD`. |
| `select-field` | RN + `RunsheetSheet` | Sheet picker for option sets too long for inline chips. |
| `segmented-control` | RN `Pressable` | See @expo/ui note below. |
| `sheet` (`RunsheetSheet`) | RN `Modal` `pageSheet` | System page-sheet chrome; opaque body. |
| `dialog` | RN `Modal` | Focus-trapped confirm. |
| `action-bar` | RN + `KeyboardStickyView` (RNKC) | Sticky footer; keyboard-aware. |
| `tab-bar-background` | `expo-blur` / `expo-glass-effect` | Behind `mobileGlassChrome`; opaque fallback. |

## `@expo/ui` classification (SDK 57, `~57.0.4`)

`@expo/ui` is **not installed**. Its SwiftUI/Jetpack-Compose controls are
promising but classified as follows for this MVP:

| Control | Classification | Decision |
| --- | --- | --- |
| `Button` | platform-specific but safe behind a wrapper | Not adopted — RN `Pressable` gives full token control over height/press/variants; @expo/ui Button styling is limited. |
| `Switch` | stable and suitable | Candidate — could back a future `switch` wrapper; RN `Switch` is adequate today. |
| `Picker` / menu | stable but insufficiently styleable | Not adopted — `select-field` sheet gives consistent cross-platform UX and testable behavior. |
| `ContextMenu` | platform-specific but safe behind a wrapper | Deferred — no MVP surface needs it yet. |
| `DateTimePicker` | overlaps community picker | Not adopted — `@react-native-community/datetimepicker` is already the Expo-recommended, widely-used control. |
| SwiftUI-only material views | experimental / iOS-only | Not adopted in feature code; `expo-glass-effect` is used only inside `tab-bar-background`. |

**Rule:** feature code never imports `@expo/ui/swift-ui`, Compose APIs, or
`expo-router` internals directly. Any adoption happens inside a `src/ui/`
wrapper, keeps an RN fallback, exposes the same typed API on both platforms, and
draws styling from `src/theme/tokens.ts`. The one internal-path exception is
`src/ui/use-prevent-remove.ts`, which isolates React Navigation's
`usePreventRemove` (not surfaced by expo-router's public barrel).
