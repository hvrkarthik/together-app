#!/usr/bin/env bash
# Builds the Android release artifacts locally (free, no EAS needed).
#   bash scripts/build-android.sh            -> signed AAB (Play) + APK (sideload)
# Signing: export TOGETHER_KEYSTORE_FILE / _PASSWORD / TOGETHER_KEY_ALIAS first
# (see docs/PUBLISHING.md). Without them the debug key is used (test builds only).
set -euo pipefail
cd "$(dirname "$0")/.."

: "${ANDROID_HOME:=${ANDROID_SDK_ROOT:-$HOME/Android/Sdk}}"
export ANDROID_HOME ANDROID_SDK_ROOT="$ANDROID_HOME" NODE_ENV=production

npx expo prebuild --platform android --clean
echo "sdk.dir=$ANDROID_HOME" > android/local.properties
(cd android && ./gradlew --no-daemon "-Dorg.gradle.jvmargs=-Xmx4g -XX:MaxMetaspaceSize=1g" ${GRADLE_EXTRA:-} :app:bundleRelease :app:assembleRelease)

echo
echo "AAB (upload to Play): android/app/build/outputs/bundle/release/app-release.aab"
echo "APK (sideload test) : android/app/build/outputs/apk/release/app-release.apk"
