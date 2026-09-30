<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/196ed622-dae9-4ac9-aae3-1e6aa783560a

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Set the `GEMINI_API_KEY` in [.env.local](.env.local) to your Gemini API key
3. Run the app:
   `npm run dev`


## 2026 Attendance & Rating Update
- Direct Organizer ↔ Worker chat UI has been removed.
- Workers can show booking-specific QR codes for check-in and check-out.
- Organizers can scan QR codes with supported browsers (or paste scanned QR text as fallback).
- QR verification updates the existing attendance/work-completion backend flow.
- Organizers can rate workers after the shift is completed, without waiting for payment to be marked paid.
- Existing OTP attendance remains available as a fallback.

Note: QR image rendering uses api.qrserver.com, so the browser needs internet access to display the QR image. Camera scanning uses the browser BarcodeDetector API where supported.
