// Repackage the repository's normalized mesh archive into a single glTF binary.
import fs from "node:fs";
import { houseData } from "../src/levels/data.js";
const data = Buffer.concat(
  [0, 1, 2].map((i) => fs.readFileSync(`media/house${i}.bin`)),
);
const gltf = {
  asset: { version: "2.0" },
  buffers: [{ byteLength: data.length }],
  bufferViews: [],
  accessors: [],
  images: [],
  textures: [],
  materials: [],
  meshes: [],
  nodes: [],
  scene: 0,
  scenes: [{ nodes: [] }],
};
let ids = {};
function view(byteOffset, byteLength, byteStride) {
  return (
    gltf.bufferViews.push({ buffer: 0, byteOffset, byteLength, byteStride }) - 1
  );
}
for (let [name, [o, count, n, id]] of Object.entries(houseData.meshes)) {
  if (!(id in ids)) {
    let image =
      id === "kit"
        ? { uri: "kit.jpg" }
        : { mimeType: "image/jpeg", bufferView: view(...houseData.maps[id]) };
    let index = gltf.images.push(image) - 1;
    gltf.textures.push({ source: index });
    ids[id] =
      gltf.materials.push({
        name: id,
        doubleSided: true,
        pbrMetallicRoughness: {
          baseColorTexture: { index },
          metallicFactor: 0,
        },
      }) - 1;
  }
  let bufferView = view(o, count * 20, 20);
  let POSITION =
      gltf.accessors.push({
        bufferView,
        count,
        componentType: 5126,
        type: "VEC3",
        min: [-0.5, -0.5, -0.5],
        max: [0.5, 0.5, 0.5],
      }) - 1,
    TEXCOORD_0 =
      gltf.accessors.push({
        bufferView,
        count,
        componentType: 5126,
        type: "VEC2",
        byteOffset: 12,
      }) - 1,
    indices =
      gltf.accessors.push({
        bufferView: view(o + count * 20, n * 2),
        count: n,
        componentType: 5123,
        type: "SCALAR",
      }) - 1;
  let mesh =
    gltf.meshes.push({
      primitives: [
        { attributes: { POSITION, TEXCOORD_0 }, indices, material: ids[id] },
      ],
    }) - 1;
  gltf.nodes.push({ name, mesh });
  gltf.scenes[0].nodes.push(mesh);
}
let json = JSON.stringify(gltf);
let j = Buffer.from(json.padEnd(Math.ceil(json.length / 4) * 4));
const ints = (...values) => Buffer.from(new Uint32Array(values).buffer);
fs.writeFileSync(
  "public/house.bin",
  Buffer.concat([
    ints(0x46546c67, 2, 28 + j.length + data.length, j.length, 0x4e4f534a),
    j,
    ints(data.length, 0x004e4942),
    data,
  ]),
);
