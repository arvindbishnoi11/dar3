#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
sdk=${ANDROID_HOME:-${ANDROID_SDK_ROOT:-}}
tools=${BUILD_TOOLS:-"$sdk/build-tools/35.0.0"}
jar="$sdk/platforms/android-35/android.jar"
jar=${PLATFORM_JAR:-$jar}
export PATH="$tools:$PATH"
out=$(mktemp -d)
trap 'rm -rf "$out"' EXIT
mkdir -p "$out"/{classes,dex,res,assets/web}
web="$out/assets/web"
cp index.html *.js *.css mira.bin scan.jpg THREE-LICENSE.txt README.md "$web/"
cp -r media "$web/"
for file in assets/*/{*walkie*,*tower_key*,*crib*,*puzzle*,ps1ps2*} assets/*/*/textures/*BaseColor.png; do
  test "$(wc -c < "$file")" -gt 1024 || { echo "Missing LFS object $file"; exit 1; }
  cp --parents "$file" "$web/"
done
aapt2 compile --dir android/res -o "$out/res"
aapt2 link -I "$jar" --manifest android/AndroidManifest.xml -A "$out/assets" -o "$out/base.apk" "$out"/res/*.flat
if [[ -n ${ECJ:-} ]];then
 java -jar "$ECJ" -1.8 -proc:none -bootclasspath "$jar:$tools/core-lambda-stubs.jar" -d "$out/classes" android/Game.java
else
 javac -source 8 -target 8 -bootclasspath "$jar:$tools/core-lambda-stubs.jar" -d "$out/classes" android/Game.java
fi
d8 --min-api 26 --lib "$jar" --output "$out/dex" "$out"/classes/com/bishnoi/dar3/*.class
(cd "$out/dex"; zip -q "$out/base.apk" classes.dex)
zipalign -f 4 "$out/base.apk" "$out/game.apk"
key="${HOME}/.android/dar3-debug.jks"
if [[ ! -f "$key" ]];then
 mkdir -p "$(dirname "$key")"
 keytool -genkeypair -keystore "$key" -alias dar3 -storepass android -keypass android -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=DAR3 Local Debug"
fi
apksigner sign --ks "$key" --ks-pass pass:android --out DAR3-Dead-Air.apk "$out/game.apk"
apksigner verify --verbose DAR3-Dead-Air.apk
