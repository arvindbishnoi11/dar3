# Hollow Ward

A first-person stealth escape game for WebGL browsers. The hospital closed in 1986. Tonight your sister called from inside. Find two fuses, bring the Isolation panel online, open the key safe and make it back to Reception. The three letters change the ending.

## Play

Download the repository ZIP and extract it. On Windows with Node.js installed, double-click **Play.bat**. Keep its window open and close it when finished. On other platforms run `node serve.cjs` and open the local address printed in the terminal. No npm install is required. Any static HTTP server can also serve the project root. Opening the HTML directly with file:// may block the face model.

- WASD moves, mouse looks, Shift sprints, F toggles the flashlight, E interacts, Esc pauses. Click Resume to recapture the mouse.
- Touch devices have a left stick and right-side look area. Use landscape for more space.
- Break line of sight before hiding. Running attracts Mira through walls. With the light off she sees a shorter distance. Three captures end the run.
- Contains sudden sounds and close-up scares. Sound can be toggled at the top right.

## Credits

Mira uses a modified **Infinite, 3D Head Scan** by Lee Perry-Smith / Infinite-Realities, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/), via the [Three.js examples](https://github.com/mrdoob/three.js/tree/dev/examples/models/gltf/LeePerrySmith). The mesh was reshaped, shaded and repacked as mira.bin. scan.jpg is the source color map. The hair, gown, hands and movement are constructed in ward.js.

Three.js r160 is bundled under MIT. See THREE-LICENSE.txt.

The modular house BaseColor atlas already in this repository supplies tile, wood and rust textures. The other scene geometry and Web Audio sounds are generated at runtime. This build requires no Git LFS downloads. Original asset rights remain with their respective creators. Verify the source pack permissions before redistributing those assets.
