#!/bin/bash
# Builds iqrae.apk without Android Studio, using Ubuntu packages:
#   sudo apt install aapt apksigner zipalign dalvik-exchange android-sdk-platform-23 default-jdk
# Keep iqrae.keystore safe: updates install over the old app only when signed with the same key.
set -euo pipefail; cd "$(dirname "$0")"
J=${ANDROID_JAR:-/usr/lib/android-sdk/platforms/android-23/android.jar}; M=app/src/main; B=build; CODE=3; NAME=1.1.1
[ -f iqrae.keystore ] || keytool -genkeypair -keystore iqrae.keystore -storepass iqrae-local -keypass iqrae-local -alias iqrae -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Iqrae"
rm -rf $B; mkdir -p $B/gen $B/cls
aapt package -f -m -J $B/gen -M $M/AndroidManifest.xml -S $M/res -A $M/assets -I "$J" -F $B/raw.apk -0 arsc -0 m4a --min-sdk-version 23 --target-sdk-version 34 --version-code $CODE --version-name $NAME
javac -nowarn -Xlint:-options -source 8 -target 8 -bootclasspath "$J" -encoding UTF-8 -d $B/cls $(find $M/java $B/gen -name '*.java')
dalvik-exchange --dex --min-sdk-version=23 --output=$B/classes.dex $B/cls
(cd $B && aapt add raw.apk classes.dex >/dev/null)
zipalign -f -p 4 $B/raw.apk $B/aligned.apk
apksigner sign --ks iqrae.keystore --ks-pass pass:iqrae-local --min-sdk-version 23 --out iqrae.apk $B/aligned.apk
echo "Built iqrae.apk"
