# DAR 3 • Dead Air — The Manor

![Title screen](../docs/title.jpg)

Mira disappeared when the hospital closed in 1986. Forty years later, a signal comes through on its emergency channel. Get inside, restore power, find the frequency and decide whether to leave with all three letters.

A single-player, offline first-person horror game for Android. Includes sudden sounds and close-up scares. The Java app hosts a bundled Three.js game in Android System WebView. A private SQLite database stores a checkpoint, sound and difficulty preferences, and best escape times. No account, server or Internet permission is needed to play the APK.

## Play

- Landscape touch controls use the left stick for movement. Drag elsewhere to look. Hold Run to sprint, tap Light to toggle your torch, and aim the center dot before tapping Use.
- Open doors, hide in lockers and watch your stamina. Break sight before hiding. Call sends a delayed noise from your current position. Move away before it rings.
- Tap Map to see the nine named areas on each of the three floors. The arrow shows your location and facing. Choose any route to track it. You can switch without losing items. At the Great Hall aim at the foot of either staircase and tap Use to change floors.
- Front door. Restore the power, tune the radio, open the safe and unchain the entrance. Escape through the garden.
- Flood tunnel. Find the missing pump parts and service card. Solve the pump panel and outrun Mira in the spillway.
- Roof rescue. Wind the clock, repair the beacon and reach the light on the west roof.
- In the final chase, weave around the barriers toward the light. The bar shows your lead over Mira. The three optional letters change the final message. Medicine can save you from one capture inside the house.
- Story and Survival allow three nights. Nightmare allows one. Pause or background the app to save. Continue restores your items and objectives at a floor landing or the start of your last chase. Starting a new run replaces the checkpoint. Press Back once to pause and again to close.

![Escape plan selector](../docs/plans.jpg)

![Upstairs gallery](../docs/gallery.jpg)

![Final chase](../docs/garden.jpg)

## Build

Use a Linux machine or WSL with Git LFS, JDK 17+, zip, Android SDK Platform 35 and Build Tools 35.0.0. Set ANDROID_HOME to the SDK directory. Use a Git clone with the original assets. Source ZIPs can contain LFS pointers.

```sh
git lfs install
git lfs pull
git lfs fsck
bash android/build.sh
```

The output is DAR3-Manor.apk, a locally debug-signed test build for Android 8+ with GLES 3 and a WebGL-capable WebView. Keep the local signing key in ~/.android for future test updates. Use your own release signing setup for store distribution. The build only packages the models, textures and audio used at runtime. No private key is committed.

For the desktop version, use Play.bat with Node.js installed, or run `node serve.cjs`. Open the local address it prints. Use WASD, mouse, Shift, E, F, Q, M for the map and Escape. The browser uses local storage for the same save slots.

## Asset sources

The game draws from all 19 GLB sources, the modular house ZIP and textures, and the seven Clement Panchout recordings in this repository. The Android package includes selected geometry, surface maps, props and compressed sound excerpts. It does not ship all the raw source data.

The runtime loads five GLBs directly (crib, walkie-talkie, key, puzzle and kitchen packs). The house pack uses selected meshes from nine other GLBs, texture samples from five building and corridor scenes, and the kit's OBJ doors, windows, carpets, posts, steps and rails. Regenerate the bundled house data from the repository root with Python, Pillow, NumPy and SciPy using `python tools/pack.py`. The music in media/ includes Dark, Exploration, Tense, Unsettling Victory, 80s Zombies Movie, I Want to Believe and The Whispering Shadows Dungeon.

The loader is a bundled Three.js r160 GLTFLoader using the supplied Three.js runtime. Check the original authors’ terms before releasing their assets publicly or commercially.

## Credits

Mira uses a modified **Infinite, 3D Head Scan** by Lee Perry-Smith / Infinite-Realities, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/), via the [Three.js examples](https://github.com/mrdoob/three.js/tree/dev/examples/models/gltf/LeePerrySmith). The mesh was reshaped, shaded and repacked as mira.bin. scan.jpg is the source color map. The hair, gown, hands and movement are constructed in ward.js.

Three.js r160 is bundled under MIT. See THREE-LICENSE.txt.
