# DAR 3 • Dead Air

![Title screen](docs/title.jpg)

Mira disappeared when the hospital closed in 1986. Forty years later, a signal comes through on its emergency channel. Get inside, restore power, find the frequency and decide whether to leave with all three letters.

A single-player, offline first-person horror game for Android. Includes sudden sounds and close-up scares. The Java app hosts a bundled Three.js game in Android System WebView. A private SQLite database stores a checkpoint, sound and difficulty preferences, and best escape times. No account, server or Internet permission is needed to play the APK.

## Play

- Landscape touch controls use the left stick for movement. Drag elsewhere to look. Hold Run to sprint, tap Light to toggle your torch, and aim the center dot before tapping Use.
- Open doors, hide in lockers and watch your stamina. Break sight before hiding. Call sends a delayed noise from your current position. Move away before it rings.
- Recover the two fuses, power the Isolation panel and tune the radio in Records. Decode the signal, unlock the Office safe and get back to Reception. The three optional letters change the ending.
- Story and Survival allow three nights. Nightmare allows one. Pause or background the app to save. Continue restores objective progress at Reception. New runs replace the single checkpoint.
- The Android Back button pauses during play. Press it again while paused to close.

![Reception](docs/reception.jpg)

## Build

Use a Linux machine or WSL with Git LFS, JDK 17+, zip, Android SDK Platform 35 and Build Tools 35.0.0. Set ANDROID_HOME to the SDK directory. Use a Git clone with the original assets. Source ZIPs can contain LFS pointers.

```sh
git lfs install
git lfs pull
git lfs fsck
bash android/build.sh
```

The output is DAR3-Dead-Air.apk, a locally debug-signed test build for Android 8+ with GLES 3 and a WebGL-capable WebView. Keep the local signing key in ~/.android for future test updates. Use your own release signing setup for store distribution. The build only packages the models, textures and audio used at runtime. No private key is committed.

For the desktop version, use Play.bat with Node.js installed, or run `node serve.cjs`. Open the local address it prints. Use WASD, mouse, Shift, E, F, Q and Escape. The browser uses local storage for the same save slots.

## Asset sources

The repository supplies the modular house BaseColor atlas, hospital crib, walkie-talkie, tower key, puzzle battery and kitchen props. Four Ogg tracks are compressed from the bundled Clement Panchout recordings Dark, Space Horror InGame Music (Exploration and Tense) and Unsettling Victory. The two longer tracks use excerpts. The loader is a bundled Three.js r160 GLTFLoader using the supplied Three.js runtime. Check the original authors’ terms before releasing their assets publicly or commercially.

## Credits

Mira uses a modified **Infinite, 3D Head Scan** by Lee Perry-Smith / Infinite-Realities, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/), via the [Three.js examples](https://github.com/mrdoob/three.js/tree/dev/examples/models/gltf/LeePerrySmith). The mesh was reshaped, shaded and repacked as mira.bin. scan.jpg is the source color map. The hair, gown, hands and movement are constructed in ward.js.

Three.js r160 is bundled under MIT. See THREE-LICENSE.txt.
