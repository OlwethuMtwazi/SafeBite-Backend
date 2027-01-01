# 🥗 SafeBite: Food Expiry Application & Inventory Manager

[![PRT 362S - Term 4 Group Project](https://img.shields.io/badge/CPUT-PRT%20362S-green.svg)](https://github.com/AidenClintonWallace/SafeBite-Backend)
[![Platform: Android (Expo/React Native)](https://img.shields.io/badge/Platform-Android-blue.svg)](https://reactnative.dev/)
[![Backend: Supabase](https://img.shields.io/badge/Backend-Supabase%20(PostgreSQL)-orange.svg)](https://supabase.com/)

SafeBite is a smart mobile application designed specifically for **Android users** in South African communities to monitor food expiration dates, reduce household food waste, track pantry inventory via barcode scanning, and flag counterfeit or unsafe food products.

---
## 📱 Mobile App Installation (Android APK)

If you'd like to test-drive the SafeBite mobile app on your Android device without setting up a local build environment, you can download the pre-compiled release:

1. Head over to the **[Releases](../../releases)** tab on the right side of this repository.
2. Download the latest **`SafeBite-v1.0.0.apk`** binary file.
3. Install the APK on your Android device (you may need to enable "Install from unknown sources" in your device settings).
4. Launch the app and either sign up or tap **Try Demo Account** to explore a preloaded pantry instantly.

### Demo Account (For Recruiters & Reviewers)
Want to see SafeBite populated with safe, expiring-soon, and expired items right away?
- **One-tap login:** Tap **Try Demo Account** on the login screen.
- **Email:** `demo@safebite.app`
- **Password:** `SafeBiteDemo2027!`

*(Note: This is a shared demo account, so items may occasionally change if multiple people test it at once. You are also free to create your own account to test from scratch.)*

---

## 🛠️ Tech Stack
- **Frontend:** React Native, Expo (SDK 54), Expo Router, Vector Icons.
- **Backend & Database:** Supabase (PostgreSQL relational database).
- **External API Integration:** Open Food Facts API for barcode metadata retrieval.
- **Target Platform:** Dedicated **Android Application** (built and deployed via EAS Build preview APKs).

