# اقرأ (Iqrae)

An offline Android app that teaches adults who cannot read to read and write Arabic. Every instruction is spoken; the learner's screens contain no text that must be read. Designed for the Samsung Galaxy Tab S6 Lite and its S Pen; runs on Android 6 and later.

## What is in version 1.1.1
- **Learning path:** 28 letters in 6 stations, in an order that allows real words from the second letter on. Each station ends with a mixed review.
- **Three parts per letter:** hear it, write it, read it. A learner who stops in the middle of a part comes back to the same step.
- **Letter positions:** every letter has different pictured words with the letter at the start, in the middle and at the end, with exercises to find, match and write them.
- **Precise writing guide:** the centre line and pen order of every letter, word and name are worked out from the font. The ink settles onto the line after each stroke. Nobody gets stuck: after three tries the learner can move on.
- **Several learners:** switch, add or rename learners; each has their own progress.
- **Close button** on the home screen.
- **Helper screen:** press and hold the person icon on the home screen for one second. See which letters need review, unlock all lessons, or replace any voice clip with your own recording.

## Build
`./build.sh` makes `iqrae.apk` on Ubuntu (packages are listed in the script). It creates `iqrae.keystore` on first run. Keep that file private and backed up: an update installs over the old app only if signed with the same key.

GitHub also builds the APK after every push to `main`, or on demand: Actions > Build APK > Run workflow. Download it from the finished run, under Artifacts. The repository secret `KEYSTORE_BASE64` (the keystore file, base64-encoded) makes those builds install as updates; without it they get a temporary key.

The Gradle files are for opening the project in Android Studio. They have not been tested yet.

## Layout
| Path | Purpose |
|---|---|
| `app/src/main/assets/js/app.js` | Screens and lesson flow |
| `app/src/main/assets/js/pad.js`, `judge.js` | Writing surface and handwriting check |
| `app/src/main/assets/js/route.js` | Finds the pen route of any written word |
| `app/src/main/java/.../MainActivity.java` | Android shell: sound, recording, saved progress |
| `tools/content.py` | Curriculum: letters, words, spoken prompts |
| `tools/voice.py` | Makes the voice clips |
| `tools/strokes.py` | Makes the pen paths of single letters from the font |
| `tools/test_judge.js`, `tools/test_ui.py` | Automatic checks |

## Credits
- Noto Naskh Arabic font: SIL Open Font License 1.1
- Pictures: Noto Emoji, Apache License 2.0
- Voice: computer-generated with Supertonic 3 by Supertone Inc. (model licence: BigScience Open RAIL-M)
