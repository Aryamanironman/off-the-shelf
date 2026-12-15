# Apple Wallet pass for Off the Shelf

Barcode message: `https://aryamanironman.github.io/` (QR format).
Scanning the pass QR with the iPhone Camera (or any phone) opens the portfolio.

## The honest catch

Apple Wallet only opens a `.pkpass` that is cryptographically signed with an
Apple Developer Program **Pass Type ID** certificate (paid Apple Developer
account, 99 USD/year) plus the Apple WWDR intermediate certificate.
There is no way to create a valid Wallet pass without those credentials.

## Option A: sign it yourself (Apple Developer account)

1. In developer.apple.com -> Certificates, Identifiers & Profiles -> Identifiers:
   create a **Pass Type ID**, e.g. `pass.com.aryamanironman.offtheshelf`.
2. Create a Pass Type ID certificate, download it, and export it from Keychain
   (or openssl) as `certs/pass.p12` with a password.
3. Download the Apple WWDR intermediate certificate:
   https://www.apple.com/certificateauthority/ (AppleWWDRCAG4.pem or G6).
4. Build the pass:

```bash
python wallet/build_pass.py \
  --pass-id pass.com.aryamanironman.offtheshelf \
  --team-id YOURTEAMID \
  --p12 certs/pass.p12 --password 'P12_PASSWORD' \
  --wwdr certs/AppleWWDRCAG4.pem \
  --out off-the-shelf.pkpass
```

5. Send `off-the-shelf.pkpass` to your iPhone (AirDrop, Files, email), tap it,
   then **Add to Apple Wallet**. Your Team ID is at the top of the Apple
   Developer account page.

## Option B: no Apple Developer account

Use a pass service that signs with its own certificate, such as Pass2U,
PassCreator or PassKit. Create a generic pass with:

- Barcode type: QR, message `https://aryamanironman.github.io/`
- Title: Aryaman Sharma / Off the Shelf
- Subtitle: AI systems that show their receipts.
- Background `#B2320E`, foreground `#F7F3EA`, label `#F7F3EA`
- Upload `icon.png` (or the 512 icon) as the pass icon

Or skip Wallet: save `public/qr.png` (also live at
https://aryamanironman.github.io/qr.png) to Photos, or use an Apple Shortcuts
widget showing a QR code on the Home Screen / Lock Screen.

## Preview (unsigned, will NOT open in Wallet)

```bash
python wallet/build_pass.py --unsigned --out off-the-shelf-unsigned.pkpass
```

## Files

- `pass.json`: generic pass with QR barcode to the portfolio
- `icon.png`, `icon@2x.png`, `icon@3x.png`, `logo.png`, `thumbnail.png`
- `build_pass.py`: builds `manifest.json` (SHA-1) and signs + zips `.pkpass`
