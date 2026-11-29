<div align="center">
  <img src="site/favicon.svg" width="84" height="84" alt="Vecka app icon" />

  <h1>Vecka</h1>
  <p><em>/ˈvɛkːa/ · Swedish for “week”</em></p>
  <p><strong>The ISO 8601 week number, always in sight in your macOS menu bar.</strong></p>

  <p>
    <a href="https://github.com/etammam/veka/actions/workflows/ci.yml"><img src="https://github.com/etammam/veka/actions/workflows/ci.yml/badge.svg" alt="CI" /></a>
    <a href="https://github.com/etammam/veka/releases"><img src="https://img.shields.io/github/v/release/etammam/veka?label=release&color=0071e3" alt="Latest Release" /></a>
    <img src="https://img.shields.io/badge/macOS-15.7%2B-111111?logo=apple&logoColor=white" alt="macOS 15.7+" />
    <img src="https://img.shields.io/badge/SwiftUI-Native-F05138?logo=swift&logoColor=white" alt="Native SwiftUI" />
  </p>

  <p>
    <a href="https://etammam.github.io/veka/">Website &amp; Interactive Preview</a>
    ·
    <a href="https://github.com/etammam/veka/releases/latest">Download</a>
    ·
    <a href="#development">Build from Source</a>
    ·
    <a href="#releasing">Releasing</a>
  </p>
</div>

---

**Vecka** is a tiny, native macOS menu bar utility that keeps the current ISO 8601 week number one glance away. Open the popover to inspect exact week boundaries or scroll through the entire year by weeks — no calendar app required.

## Features

| | |
| :--- | :--- |
| **Always in your menu bar** | Displays `Week N` right beside your clock and refreshes every minute so it rolls over cleanly at Monday midnight without relaunching. |
| **Clear week boundaries** | Shows the exact Monday start and Sunday end dates at a glance, automatically appending the year when a week straddles December and January. |
| **Year-by-weeks calendar** | Scroll every week (`W1`–`W52`/`W53`) in a compact Monday-to-Sunday grid, browse past or future years, and click the year label to jump straight back to the current week. |
| **Strict ISO 8601 math** | Handles 53-week years, cross-year boundaries, and Daylight Saving Time transitions using `Calendar(identifier: .iso8601)` calendar arithmetic. |
| **Pure native SwiftUI** | Zero third-party dependencies. Adapts automatically to macOS light mode, dark mode, and your system accent color. |

## Installation

### Homebrew

```sh
brew tap etammam/veka https://github.com/etammam/veka
brew install --cask vecka
```

### Download from GitHub Releases

1. Download the latest `.dmg` or `.zip` from the [GitHub Releases](https://github.com/etammam/veka/releases/latest) page.
2. Drag **Vecka.app** into your **Applications** folder.
3. Launch **Vecka** — it lives quietly in your menu bar with no dock icon.

> [!NOTE]
> **First launch on macOS:** Release builds are ad-hoc signed and not notarized. If macOS blocks the first launch, open **System Settings → Privacy & Security → Open Anyway** and confirm (see [Apple's guide](https://support.apple.com/en-us/102445)), or clear the quarantine attribute in Terminal:
>
> ```sh
> xattr -cr /Applications/Vecka.app
> ```

### Requirements

- **macOS 15.7** or later

## ISO 8601 Rules

Calendar week math has subtle edge cases around New Year's Eve, 53-week years, and clock shifts. Vecka follows the ISO 8601 standard strictly:

- **Monday to Sunday** — Every week starts on Monday and ends on Sunday (7 days).
- **Week 1 anchor** — Week 1 is the week containing **January 4** (equivalently, the year's first Thursday), even when its Monday falls in late December.
- **52 or 53 weeks** — ISO years such as `2020`, `2026`, and `2032` contain a 53rd week that can extend into early January.
- **DST-safe intervals** — Weeks advance by calendar days rather than fixed `7 × 24 h` durations, so spring (`167 h`) and autumn (`169 h`) transitions never drift off Monday midnight.

You can also try the interactive **Date → ISO Week Inspector** on the [Vecka website](https://etammam.github.io/veka/#iso-8601).

## Development

### Prerequisites

- **macOS** with **Xcode** (supporting macOS 15.7+)

### Build & Run

```sh
git clone https://github.com/etammam/veka.git
cd veka
open Vecka.xcodeproj
```

Select the **Vecka** scheme in Xcode and press `⌘R` to build and run.

### Running Tests

Run the Swift Testing unit suite for ISO 8601 week math:

```sh
xcodebuild test \
  -project Vecka.xcodeproj \
  -scheme Vecka \
  -destination 'platform=macOS' \
  CODE_SIGNING_ALLOWED=NO
```

### Project Structure

```text
.
├── src/Vecka/
│   ├── VeckaApp.swift          # MenuBarExtra entry point & minute refresh model
│   ├── ContentView.swift       # Popover UI, week summary, and scrollable year grid
│   ├── Week.swift              # ISO 8601 Week model & WeekMath calendar logic
│   └── Assets.xcassets/        # App icon and accent color assets
├── test/VeckaTests/
│   └── WeekMathTests.swift     # Swift Testing suite (edge cases, 53-week years, DST)
├── site/                       # Static landing page & interactive preview (GitHub Pages)
├── Casks/vecka.rb              # Homebrew Cask definition (auto-updated on release)
├── Vecka.xcodeproj/            # Xcode project
├── .releaserc.json             # semantic-release & DMG/ZIP packaging configuration
└── .github/workflows/
    ├── ci.yml                  # macOS build & test workflow
    ├── release.yml             # Manual semantic-release workflow on main
    └── pages.yml               # GitHub Pages deployment for site/
```

## Releasing

Start a release manually from **Actions → Release → Run workflow**, selecting `main`. [semantic-release](https://github.com/semantic-release/semantic-release) chooses the version from Conventional Commits (`feat:`, `fix:`, etc.) and publishes only when there are releasable changes. The Release workflow reuses CI to run the Swift tests, builds and packages the app, updates `Casks/vecka.rb` with the new version and DMG SHA-256, and publishes the ZIP and DMG together. No paid Apple account is required; downloads use ad hoc signing and are not notarized.

## Contributing

Issues and pull requests are welcome. Pull requests automatically run the macOS build and Swift unit tests via GitHub Actions. Please use [Conventional Commits](https://www.conventionalcommits.org/) for commit messages.
