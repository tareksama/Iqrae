# اقرأ (Iqrae)

An offline Android app that teaches adults who cannot read to read and write Arabic. Every instruction is spoken; the learner's screens contain no text that must be read. Designed for the Samsung Galaxy Tab S6 Lite and its S Pen; runs on Android 6 and later.

## What is in version 1.0
- 28 letter lessons, ordered so that real words can be read from the second lesson on.
- Each lesson: listen, find the picture, find the letter, shapes by position, trace, write alone, syllables, read and write words, review.
- Handwriting checked on the device, including dots. Nobody gets stuck: after three tries the learner can move on.
- Tracing the learner's own name.
- Helper screen: press and hold the person icon on the home screen for one second. Set the name, see which letters need review, and replace any voice clip with your own recording or dialect.

## Build
`./build.sh` makes `iqrae.apk` on Ubuntu (packages are listed in the script). It creates `iqrae.keystore` on first run. Keep that file private and backed up: an update installs over the old app only if signed with the same key.

GitHub also builds the APK after every push to `main`, or on demand: Actions > Build APK > Run workflow. Download it from the finished run, under Artifacts. The repository secret `KEYSTORE_BASE64` (the keystore file, base64-encoded) makes those builds install as updates; without it they get a temporary key.

The Gradle files are for opening the project in Android Studio. They have not been tested yet.

## Layout
| Path | Purpose |
|---|---|
| `app/src/main/assets/js/app.js` | Screens and lesson flow |
| `app/src/main/assets/js/pad.js`, `judge.js` | Writing surface and handwriting check |
| `app/src/main/java/.../MainActivity.java` | Android shell: sound, recording, saved progress |
| `tools/content.py` | Curriculum: letters, words, spoken prompts |
| `tools/voice.py` | Makes the voice clips |
| `tools/strokes.py` | Makes the pen paths from the font |
| `tools/test_judge.js`, `tools/test_ui.py` | Automatic checks |

## Credits
- Noto Naskh Arabic font: SIL Open Font License 1.1
- Pictures: Noto Emoji, Apache License 2.0
- Voice: Piper `ar_JO-kareem-medium`. Its dataset licence is not clearly stated; replace the clips with recordings by a person before publishing the app.
