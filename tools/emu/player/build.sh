#!/bin/bash
# The test player for tools/emu/extra.mjs: out/player.apk (after ./build.sh, which makes the key).
set -euo pipefail
cd "$(dirname "$0")/../../.."
BT="$(ls -d "$ANDROID_HOME"/build-tools/* | grep -v -- "-rc" | sort -V | tail -1)"; JAR=""
for v in 34 35; do [ -f "$ANDROID_HOME/platforms/android-$v/android.jar" ] && JAR="$ANDROID_HOME/platforms/android-$v/android.jar"; done
B=out/build-player; rm -rf "$B"; mkdir -p "$B/c"
"$BT/aapt2" link -o "$B/a.apk" -I "$JAR" --manifest tools/emu/player/AndroidManifest.xml --min-sdk-version 26 --target-sdk-version 29
javac -source 8 -target 8 -bootclasspath "$JAR" -Xlint:-options -d "$B/c" tools/emu/player/Player.java
"$BT/d8" --min-api 26 --lib "$JAR" --output "$B" $(find "$B/c" -name '*.class')
(cd "$B" && zip -qj a.apk classes.dex) && "$BT/zipalign" -f 4 "$B/a.apk" "$B/b.apk"
"$BT/apksigner" sign --ks keystore/homedash.jks --ks-pass pass:homedash --out out/player.apk "$B/b.apk"
echo "Built out/player.apk"
