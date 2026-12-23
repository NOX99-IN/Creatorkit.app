# CreatorKit Android

This Android companion opens the live CreatorKit workspace in a browser Custom Tab. It requires an internet connection and a browser on the device. The website supplies the workspace interface and data.

## Build

Use JDK 17, Android SDK Platform 35, Build Tools 35.0.0 and Gradle 8.11.1. From this directory run `gradle :app:assembleDebug`. The APK is written to `app/build/outputs/apk/debug/app-debug.apk`.

The GitHub Actions workflow **Build Android APK** also produces a downloadable debug APK artifact named **CreatorKit-Android-debug**. This is a testing build. A separately prepared release build and device testing are needed for public distribution or a Play Store submission.
