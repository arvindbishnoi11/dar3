# The Last Frequency

**By Arvind Bishnoi**

![Android cover](docs/android-cover.jpg)

First-person Android and desktop WebGL2 survival horror. You wake in the master bedroom with five days to leave a house still broadcasting on an emergency frequency. The Caretaker can hear your movements and will follow you between floors.

Use Node 22 and run `npm install`, then `npm run dev`. Open the printed URL in a desktop browser. `npm run build` produces a static site in `dist/` for hosting at the web root. `npm test` runs the simulation checks against the packed geometry.
## Android APK

Push this version to `main` or an `arena/**` branch with GitHub Actions enabled. Under **Actions → Android APK**, open the successful run, download **The-Last-Frequency-Android** in Artifacts and unzip `The-Last-Frequency.apk`. The workflow also supports manual dispatch once on the default branch. The package is debug-signed, not a Play Store release. Hosted builds use fresh signing keys; replacing a previous install with a different key requires uninstalling it first, deleting local progress.

Local Linux build: install JDK 17, zip, Node 22, Android SDK platform 35 and build-tools 35.0.0, set `ANDROID_HOME`, run `npm ci && npm run apk`. This packages `dist/` and does not need LFS or a running web server. Requires Android 8+, WebGL2 and an up-to-date Android System WebView. The previous game is archived under android/legacy.html.

Use landscape orientation. Move with the left stick, swipe to look, hold Run or Low, tap Use to interact. Bag opens inventory. Back pauses or resumes. Each difficulty and escape route records its own fastest successful time.

## Controls

- WASD: walk; mouse: aim. If pointer lock is denied, click the canvas or drag with the left button.
- Shift: sprint. Ctrl or C: crouch. Use C if your browser reserves Ctrl+W. Walk onto stairs from the open landing; movement follows the stair slope, with no free jumping.
- E: interact or leave hiding. Look at a wardrobe or bed to hide. Break line of sight first.
- Tab: inventory and plans. Select items to read clues or hold them. G drops the selected item, attracting attention. Puzzle stations check your whole inventory when you press E.
- F: flashlight. Esc: pause. Continue uses this browser's local storage. New Game replaces the checkpoint.

The staircase is in the middle; approach from the north to descend or south to ascend. The front entrance has three separate interaction points. For the vehicle route repair the car in the garage and then use the outside yard gate. For the basement route restore the generator and pump before cutting through the flood tunnel. Hard mode drops your selected tool at the point of capture. Day five is the last attempt.

## Assets and constraints

The checkout's 19 GLBs, seven WAVs and modular ZIP under `assets/` were all Git LFS pointer text (130–133 bytes). `git lfs install` and `git lfs pull` failed because the git-lfs executable was absent; the release download could not be retrieved. No raw meshes, WAV waveforms or ZIP contents could be independently inspected. Do not feed these pointers to a loader. With a full LFS installation run those commands and `git lfs fsck` before any raw-asset work.

The game instead uses real extracted geometry in `media/house0.bin` through `house2.bin` and the checked-in manifest, including kit doors, carpets, windows, kitchen, furniture, pipes and salvage props. `node tools/runtime.mjs` wraps those normalized vertex/index buffers and JPEG materials in a glTF binary, `public/house.bin` (extension avoids the repository's LFS rule). GLTFLoader reads this asset. `public/kit.jpg` is a 1024px reduction of the available modular BaseColor PNG. The other available kit maps are not required. The building layout, enemy, item substitutes, car body, mechanisms and surface patterns are procedural. Title art is generated. Music: Clement Panchout, repository Exploration and Tense Ogg excerpts. Effects use Web Audio synthesis. Radio dialogue is presented as text with static, not a voiced performance.

Tests exercise colliders, routes to rooms and interaction positions, puzzle prerequisites, hearing and pursuit. They do not substitute for full real-time playthroughs or performance measurements on target hardware.
