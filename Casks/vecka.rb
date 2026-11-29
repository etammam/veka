cask "vecka" do
  version "1.0.0"
  sha256 :no_check

  url "https://github.com/etammam/veka/releases/download/v#{version}/Vecka-#{version}.dmg"
  name "Vecka"
  desc "ISO 8601 week numbers in your macOS menu bar"
  homepage "https://etammam.github.io/veka/"

  depends_on macos: ">= :sequoia"

  app "Vecka.app"

  zap trash: [
    "~/Library/Preferences/etammam.veka.plist",
  ]

  caveats <<~EOS
    Vecka is ad-hoc signed and not notarized.
    If macOS blocks the first launch, open:
      System Settings -> Privacy & Security -> Open Anyway
    Or clear the quarantine attribute in Terminal:
      xattr -cr /Applications/Vecka.app
  EOS
end
