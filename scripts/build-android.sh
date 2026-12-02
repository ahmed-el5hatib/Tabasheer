#!/bin/bash
# Builds a debug-signed Android APK that wraps src/ in a Capacitor WebView.
# Needs: Node 18+, JDK 17, Android SDK (preinstalled on GitHub's ubuntu runners). Output: dist/Tabasheer-<version>-debug.apk
# The app already falls back to browser storage (localStorage) when window.nativeStore is missing, so src/ runs unchanged.
# TeX compile and the Electron-only updater are not available on Android (they need window.nativeStore).
set -e
ROOT="$(cd "$(dirname "$0")/.." && pwd)"; VER=$(node -p "require('$ROOT/package.json').version")
B="$ROOT/android-build"; rm -rf "$B"; mkdir -p "$B/www"; cd "$B"
cat > package.json <<J
{"name":"tabasheer-android","version":"$VER","private":true}
J
npm i --no-audit --no-fund @capacitor/core@6 @capacitor/cli@6 @capacitor/android@6
cp -r "$ROOT/src/." www/
cat > capacitor.config.json <<J
{"appId":"io.github.tabasheer","appName":"Tabasheer","webDir":"www","android":{"allowMixedContent":false}}
J
npx cap add android
npx cap sync android
CODE=$(node -e "const [a,b,c]='$VER'.split('.').map(Number);console.log(a*10000+b*100+c)")
sed -i "s/versionCode 1/versionCode $CODE/; s/versionName \"1.0\"/versionName \"$VER\"/" android/app/build.gradle
(cd android && ./gradlew --no-daemon assembleDebug)
mkdir -p "$ROOT/dist"; cp android/app/build/outputs/apk/debug/app-debug.apk "$ROOT/dist/Tabasheer-$VER-debug.apk"
ls -l "$ROOT/dist"/*.apk
