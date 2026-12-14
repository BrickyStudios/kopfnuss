#!/bin/bash
# Baut Kopfnuss.apk ohne Gradle. Schlüssel: ~/.config/kopfnuss (ohne ihn keine Updates über die alte App).
set -euo pipefail
cd "$(dirname "$0")"
SDK=${ANDROID_SDK:-$HOME/.bubblewrap/android_sdk}; BT=$SDK/build-tools/35.0.0; JAR=$SDK/platforms/android-35/android.jar
export JAVA_HOME=${JAVA_HOME_17:-$HOME/.bubblewrap/jdk-17.0.20.1+1}; export PATH=$JAVA_HOME/bin:$PATH
KEY=$HOME/.config/kopfnuss
if [ ! -f "$KEY/release.jks" ]; then
  mkdir -p "$KEY"; chmod 700 "$KEY"
  (umask 077; head -c 24 /dev/urandom | base64 | tr -d '/+=\n' > "$KEY/passwort"
  keytool -genkeypair -keystore "$KEY/release.jks" -alias kopfnuss -keyalg RSA -keysize 3072 -validity 10000 \
    -dname CN=BrickyStudios -storepass:file "$KEY/passwort" -keypass:file "$KEY/passwort")
fi
T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
mkdir -p "$T"/{assets,gen,cls}
cp index.html style.css app.js bilder.js engine.js icon.svg jost.woff2 OFL-Jost.txt "$T/assets/"
"$BT/aapt2" compile --dir android/res -o "$T/res.zip"
"$BT/aapt2" link -I "$JAR" --manifest android/AndroidManifest.xml -A "$T/assets" --java "$T/gen" -o "$T/app.apk" "$T/res.zip"
javac -nowarn --release 11 -cp "$JAR" -d "$T/cls" "$T"/gen/io/github/brickystudios/kopfnuss/R.java android/MainActivity.java
"$BT/d8" --release --min-api 26 --lib "$JAR" --output "$T" "$T"/cls/io/github/brickystudios/kopfnuss/*.class
python3 -c "import sys,zipfile; zipfile.ZipFile(sys.argv[1],'a',zipfile.ZIP_DEFLATED).write(sys.argv[2],'classes.dex')" "$T/app.apk" "$T/classes.dex"
"$BT/zipalign" -f 4 "$T/app.apk" "$T/aligned.apk"
"$BT/apksigner" sign --ks "$KEY/release.jks" --ks-pass "file:$KEY/passwort" --out Kopfnuss.apk "$T/aligned.apk"
rm -f Kopfnuss.apk.idsig; ls -lh Kopfnuss.apk
