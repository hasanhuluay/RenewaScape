"use strict";
// Importing required modules from Three.js
import * as THREE from 'three';
import { ImprovedNoise } from 'three/addons/math/ImprovedNoise.js';
import { FirstPersonControls } from 'three/addons/controls/FirstPersonControls.js';
import { TextureLoader } from 'three';

import * as battery from './battery.js';
import { updateTotalEnergy } from "./battery.js";
import * as listeners from './eventListeners.js';
import * as windmill from "./windmill.js";
import { loadHomeObj } from "./home.js";

windmill.loadModel();
loadHomeObj();
// Initialize the scene, camera, and renderer
export const scene = new THREE.Scene();
export const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 10000);
export var stones = [];
export var trees = [];
export var isToon = false;

const renderer = new THREE.WebGLRenderer();

renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);
// Load textures for the terrain
const textureLoader = new TextureLoader();
const grassTexture = textureLoader.load('./textures/grass.jpg'); // Load the grass texture
const snowTexture = textureLoader.load('./textures/snow.jpg'); // Load the snow texture
const dirtTexture = textureLoader.load('./textures/dirt.jpg');

const grassBumpTexture = textureLoader.load('./textures/grass_bump.jpg', function (texture) {
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(10, 10);
});
const snowBumpTexture = textureLoader.load('./textures/snow_bump.jpg', function (texture) {
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(20, 20);
}
);
const dirtBumpTexture = textureLoader.load('./textures/dirt_bump.jpg', function (texture) {
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(10, 10);
}
);
const sunTexture = textureLoader.load('./textures/sun.png');
//add wind_turbine.obj

const loader = new THREE.CubeTextureLoader();
loader.setPath('./textures/skybox/');

const textureCube = loader.load([
    'ft.png', 'bk.png',
    'up.png', 'dn.png',
    'rt.png', 'lf.png'
]);
function SetSkybox() {
    const skyboxMaterial = new THREE.ShaderMaterial({
        side: THREE.BackSide,
        uniforms: {
            cubemap: { value: textureCube }
        },
        vertexShader: vsSourceSkybox,
        fragmentShader: fsSourceSkybox
    });
    const skybox = new THREE.Mesh(new THREE.OctahedronGeometry(5000, 5), skyboxMaterial);
    scene.add(skybox);
}

function CreateSun() {
    const sunGeometry = new THREE.PlaneGeometry(2000, 2000, 1, 1);
    //no texture
    const sunMaterial = new THREE.MeshBasicMaterial({ map: sunTexture, transparent: true, opacity: 1, side: THREE.DoubleSide });
    const sun = new THREE.Mesh(sunGeometry, sunMaterial);
    sun.rotation.x = Math.PI / 2;
    sun.position.set(0, 4500, 0);
    return sun;
}

var sun = CreateSun();
scene.add(sun);
SetSkybox();
var smash = 0;
var smashDirection = true;

export const spotLight = new THREE.SpotLight(0xffff66, 1);
spotLight.position.set(0, 4500, 0);
spotLight.power = 10000000;
spotLight.angle = Math.PI / 4;
spotLight.distance = 10000;
scene.add(spotLight);

export const spotLight2 = new THREE.SpotLight(0xffffff, 1);
spotLight2.position.set(0, 4500, 0);
spotLight2.power = 10000000;
spotLight2.angle = Math.PI / 4;
spotLight2.distance = 10000;
scene.add(spotLight2);

const ambientLight = new THREE.AmbientLight(0xffffff, 1);
scene.add(ambientLight);

var negativeSpotLight;
var lmat = m4.lookAt(sun.position.toArray(), [0, 0, 0], [0, 1, 0]);
negativeSpotLight = [-lmat[8], -lmat[9], -lmat[10]];


export const windmillStarterMaterial = new THREE.ShaderMaterial({
    vertexShader: starterVertexShader,
    fragmentShader: starterFragmentShader,
    uniforms: {
        time: { value: 0 },
        smash: { value: smash }
    }
});
var limit = 0.1;
export const windmillToonMaterial = new THREE.ShaderMaterial({
    vertexShader: toonVertexShader,
    fragmentShader: toonFragmentShader,
    uniforms: {
        lightWorldPosition: { value: sun.position },
        viewWorldPosition: { value: camera.position },
        worldInverseTranspose: { value: camera.modelViewMatrix.invert().transpose() },
        color: { value: new THREE.Vector4(0.9, 0.9, 0.9, 1) },
        lightDir: { value: negativeSpotLight },
        limit: { value: limit },

    }
});
export const grassToonMaterial = new THREE.ShaderMaterial({
    vertexShader: toonVertexShader,
    fragmentShader: toonFragmentShader,
    uniforms: {
        lightWorldPosition: { value: sun.position },
        viewWorldPosition: { value: camera.position },
        worldInverseTranspose: { value: camera.modelViewMatrix.invert().transpose() },
        color: { value: new THREE.Vector4(0.0, 0.5, 0.0, 1) },
        lightDir: { value: negativeSpotLight },
        limit: { value: limit },

    }
});

export const snowToonMaterial = new THREE.ShaderMaterial({
    vertexShader: toonVertexShader,
    fragmentShader: toonFragmentShader,
    uniforms: {
        lightWorldPosition: { value: sun.position },
        viewWorldPosition: { value: camera.position },
        worldInverseTranspose: { value: camera.modelViewMatrix.invert().transpose() },
        color: { value: new THREE.Vector4(1, 1, 1, 1) },
        lightDir: { value: negativeSpotLight },
        limit: { value: limit },

    }
});

export const dirtToonMaterial = new THREE.ShaderMaterial({
    vertexShader: toonVertexShader,
    fragmentShader: toonFragmentShader,
    uniforms: {
        lightWorldPosition: { value: sun.position },
        viewWorldPosition: { value: camera.position },
        worldInverseTranspose: { value: camera.modelViewMatrix.invert().transpose() },
        color: { value: new THREE.Vector4(0.5, 0.25, 0, 1) },
        lightDir: { value: negativeSpotLight },
        limit: { value: limit },

    }
});

function changeMaterials() {
    if (isToon) {

        windmill.windmills.forEach(obj => {
            obj.blade.traverse((mesh) => {
                mesh.material = baseMaterial;
            });
            obj.base.traverse((mesh) => {
                if (mesh != obj.base.userData.boundingBox) {
                    mesh.material = baseMaterial;
                }
            });
        });
        terrain.material = [grassMaterial, snowMaterial, dirtMaterial];
        isToon = false;
    }
    else {
        windmill.windmills.forEach(obj => {
            obj.blade.traverse((mesh) => {
                mesh.material = windmillToonMaterial;
            });
            obj.base.traverse((mesh) => {
                if (mesh != obj.base.userData.boundingBox) {
                    mesh.material = windmillToonMaterial;
                }
            });
        });
        terrain.material = [grassToonMaterial, snowToonMaterial, dirtToonMaterial];
        isToon = true;
    }
}

const grassMaterial = new THREE.MeshPhongMaterial({

    map: grassTexture,
    bumpMap: grassBumpTexture,
    bumpScale: 1,
    shininess: 30, // Parlaklık seviyesi
    specular: 0x88ff88, // Yansıma rengi
    color: 0x30da00, // Çimen rengi
    side: THREE.DoubleSide

});
const dirtMaterial = new THREE.MeshPhongMaterial({

    map: dirtTexture,
    bumpMap: dirtBumpTexture,
    bumpScale: 1,
    shininess: 20, // Parlaklık seviyesi
    specular: 0x664c33, // Yansıma rengi (kahverengi tonu)
    color: 0x9b7513, // Toprak rengi (kahverengi tonu)
    side: THREE.DoubleSide

});
const snowMaterial = new THREE.MeshPhongMaterial({

    map: snowTexture,
    bumpMap: snowBumpTexture,
    bumpScale: 1,
    shininess: 80, // Parlaklık seviyesi
    specular: 0xffffff, // Yansıma rengi (beyaz tonu)
    color: 0xffffff, // Kar rengi (beyaz tonu)
    side: THREE.DoubleSide,

});

/////////////GENERATE TERRAIN ////////////////
// Create a terrain using Perlin noise for height data
function GenerateTerrain(size = 156, scale = 0.06) {

    const data = new Uint8Array(size * size);
    const perlin = new ImprovedNoise();
    const seed = Math.random();
    // Generate height data using Perlin noise
    for (let i = 0; i < size; i++) {
        for (let j = 0; j < size; j++) {
            const value = perlin.noise(i * scale + seed, j * scale + seed, seed) * 128 + 128;
            data[i * size + j] = value;
        }
    }

    // Create a plane geometry for the terrain
    const geometry = new THREE.PlaneGeometry(2000, 2000, size - 1, size - 1);
    geometry.rotateX(- Math.PI / 2);
    const positionAttribute = geometry.getAttribute('position');
    const indexAttribute = geometry.getIndex();
    var grassArea = [];
    var snowArea = [];
    var dirtArea = [];
    for (let i = 0; i < positionAttribute.array.length; i += 3) {
        const y = data[i / 3] * 0.5;
        positionAttribute.array[i + 1] = y;
        if (y > 95) {
            snowArea.push(i / 3);
        }
        else if (y > 50) {
            grassArea.push(i / 3);
        }
        else {
            dirtArea.push(i / 3);
        }
    }
    var grassAreaIndex = [];
    var snowAreaIndex = [];
    var dirtAreaIndex = [];
    for (let i = 0; i < indexAttribute.array.length; i += 3) {
        let grassCount = 0;
        let snowCount = 0;
        if (grassArea.includes(indexAttribute.array[i])) {
            grassCount++;
        }
        else if (snowArea.includes(indexAttribute.array[i])) {
            snowCount++;
        }
        if (grassArea.includes(indexAttribute.array[i + 1])) {
            grassCount++;
        }
        else if (snowArea.includes(indexAttribute.array[i + 1])) {
            snowCount++;
        }
        if (grassArea.includes(indexAttribute.array[i + 2])) {
            grassCount++;
        }
        else if (snowArea.includes(indexAttribute.array[i + 2])) {
            snowCount++;
        }
        if (grassCount == 3 || grassCount == 2) {
            grassAreaIndex.push(i);
        }
        else if (snowCount == 3 || snowCount == 2) {
            snowAreaIndex.push(i);
        }
        else {
            dirtAreaIndex.push(i);
        }
    }
    let combo = 1;
    let lastIndex = -3;
    let starter = 0;
    for (let i = 0; i < grassAreaIndex.length; i++) {
        if (grassAreaIndex[i] == lastIndex + 3) {
            combo++;

        }
        else {
            geometry.addGroup(grassAreaIndex[starter], 3 * combo, 0);
            starter = i;
            combo = 1;
        }
        if (i == grassAreaIndex.length - 1) {
            geometry.addGroup(grassAreaIndex[starter], 3 * combo, 0);
        }
        lastIndex = grassAreaIndex[i];
    }

    combo = 1;
    lastIndex = -3;
    starter = 0;
    for (let i = 0; i < snowAreaIndex.length; i++) {
        if (snowAreaIndex[i] == lastIndex + 3) {
            combo++;

        }
        else {
            geometry.addGroup(snowAreaIndex[starter], 3 * combo, 1);
            combo = 1;
            starter = i;
        }
        if (i == snowAreaIndex.length - 1) {
            geometry.addGroup(snowAreaIndex[starter], 3 * combo, 1);
        }
        lastIndex = snowAreaIndex[i];
    }

    combo = 1;
    lastIndex = -3;
    starter = 0;
    for (let i = 0; i < dirtAreaIndex.length; i++) {
        if (dirtAreaIndex[i] == lastIndex + 3) {
            combo++;
        }
        else {
            geometry.addGroup(dirtAreaIndex[starter], 3 * combo, 2);
            combo = 1;
            starter = i;
        }
        if (i == dirtAreaIndex.length - 1) {
            geometry.addGroup(dirtAreaIndex[starter], 3 * combo, 2);
        }
        lastIndex = dirtAreaIndex[i];
    }

    var terrain = new THREE.Mesh(geometry, [grassMaterial, snowMaterial, dirtMaterial]);
    return terrain;
}

export function getHeightAtTerrain(x, z) {
    // İlk olarak, terrain mesh'in pozisyonunu al
    const position = terrain.position;

    // Terrain'in boyutlarını al
    const terrainWidth = terrain.geometry.parameters.width;
    const terrainHeight = terrain.geometry.parameters.height;

    // Normalize edilmiş koordinatları hesapla (0-1 aralığında)
    const normalizedX = (x - (position.x - terrainWidth / 2)) / terrainWidth;
    const normalizedZ = (z - (position.z - terrainHeight / 2)) / terrainHeight;

    // 0-1 aralığında normalleştirilmiş koordinatları 0 ile size arasındaki indis aralığına dönüştür
    const size = terrain.geometry.parameters.widthSegments + 1;
    const pixelX = Math.floor(normalizedX * size);
    const pixelZ = Math.floor(normalizedZ * size);

    // Uygun indeksteki yüksekliği al
    const heightMap = terrain.geometry.attributes.position.array;
    const index = (pixelZ * size + pixelX) * 3 + 1; // 1, yükseklik bilgisinin saklandığı yükseklik değerinin indeksidir

    return heightMap[index];
}


export const terrain = GenerateTerrain();
scene.add(terrain);



export const bladeMaterial = new THREE.ShaderMaterial({
    vertexShader: bladeVertexShader,
    fragmentShader: bladeFragmentShader
});

export const baseMaterial = new THREE.ShaderMaterial({
    vertexShader: baseVertexShader,
    fragmentShader: baseFragmentShader,
    uniforms: {
        Ka: { value: 1 },
        Kd: { value: 1 },
        Ks: { value: 1 },
        shininessVal: { value: 51.2 },
        ambientColor: { value: new THREE.Vector4(0.19225, 0.19225, 0.19225, 1) },
        diffuseColor: { value: new THREE.Vector4(0.50754, 0.50754, 0.50754, 1) },
        specularColor: { value: new THREE.Vector4(0.508273, 0.508273, 0.508273, 1) },
        generalLightPos: { value: spotLight2.position },
        generalLightColor: { value: spotLight2.color },
        sunPos: { value: spotLight.position },
        sunColor: { value: spotLight.color },
    }

});



//Wind Mill Creation and object placement logic.
///////////////////////////////////


export let boundingBoxes = [];  // Array to store bounding boxes



// Add event listeners for the Apply and Cancel buttons
export const applyButton = document.getElementById('applyButton');
export const cancelButton = document.getElementById('cancelButton');
export const infoBox = document.getElementById('infoBox');



// Function to get the terrain height at a given (x, z) position
function getTerrainHeightAt(x, z) {
    // Implement this function based on your terrain's data structure
    // This is a placeholder function and needs to be adapted for your specific terrain
    const terrainPosition = terrain.geometry.attributes.position;
    const terrainWidth = terrain.geometry.parameters.width;
    const terrainHeight = terrain.geometry.parameters.height;
    const gridX = Math.floor((x + terrainWidth / 2) / terrainWidth * (terrain.geometry.parameters.widthSegments + 1));
    const gridZ = Math.floor((z + terrainHeight / 2) / terrainHeight * (terrain.geometry.parameters.heightSegments + 1));
    const heightIndex = gridZ * (terrain.geometry.parameters.widthSegments + 1) + gridX;
    return terrainPosition.array[heightIndex * 3 + 1];
}

function createTree(x, y, z) {
    // Create tree trunk
    const trunkGeometry = new THREE.CylinderGeometry(2, 2, 10, 8);
    const trunkMaterial = new THREE.MeshPhongMaterial({ color: 0x8B4513 });
    const trunk = new THREE.Mesh(trunkGeometry, trunkMaterial);
    trunk.position.set(0, 5, 0);

    // Create tree crown (a simple cone)
    const crownGeometry = new THREE.ConeGeometry(10, 20, 8);
    const crownMaterial = new THREE.MeshPhongMaterial({ color: 0x228B22 });
    const crown = new THREE.Mesh(crownGeometry, crownMaterial);
    crown.position.set(0, 20, 0);

    // Combine trunk and crown into a single object
    var base = new THREE.Mesh();
    base.position.copy(new THREE.Vector3(x, y, z));
    base.add(trunk);
    base.add(crown);

    // Create a bounding box
    const boundingBoxGeometry = new THREE.BoxGeometry(20, 60, 25); // Adjust the size as needed
    const boundingBoxMaterial = new THREE.MeshBasicMaterial({ color: 0xff0000, wireframe: true, visible: true }); // Initially invisible
    const boundingBox = new THREE.Mesh(boundingBoxGeometry, boundingBoxMaterial);
    boundingBox.position.set(0, 0, 0);

    // Add bounding box to the windmill
    base.add(boundingBox);
    base.userData.boundingBox = boundingBox;
    base.userData.type = "tree";

    // Add the bounding box to the array
    boundingBoxes.push(boundingBox);

    return base;
}

function placeTreesOnTerrain() {
    const treeCount = 100; // Adjust the number of trees as needed

    for (let i = 0; i < treeCount; i++) {
        // Generate random positions for trees within the terrain bounds
        const randomX = Math.random() * 2000 - 1000;
        const randomZ = Math.random() * 2000 - 1000;
        const terrainHeight = getTerrainHeightAt(randomX, randomZ, terrain);
        const randomY = terrainHeight - 1; // Adjust the height above the terrain

        const tree = createTree(randomX, randomY, randomZ);
        trees.push(tree);
        scene.add(tree);
    }
}

function createStone(x, y, z, size) {
    // Create stone geometry (you can use different geometry for stones)
    const stoneGeometry = new THREE.SphereGeometry(size, 8, 8);
    const stoneMaterial = new THREE.MeshPhongMaterial({ color: 0x808080 });
    const stone = new THREE.Mesh(stoneGeometry, stoneMaterial);
    stone.position.set(0, 0, 0);

    var base = new THREE.Mesh();
    base.position.copy(new THREE.Vector3(x, y, z));
    base.add(stone);

    // Create a bounding box
    const boundingBoxGeometry = new THREE.BoxGeometry(size * 2, size * 2, size * 2); // Adjust the size as needed
    const boundingBoxMaterial = new THREE.MeshBasicMaterial({ color: 0xff0000, wireframe: true, visible: true }); // Initially invisible
    const boundingBox = new THREE.Mesh(boundingBoxGeometry, boundingBoxMaterial);
    boundingBox.position.set(0, 0, 0);

    // Add bounding box to the windmill
    base.add(boundingBox);
    base.userData.boundingBox = boundingBox;
    base.userData.type = "stone";
    // Add the bounding box to the array
    boundingBoxes.push(boundingBox);

    return base;
}

function placeStonesOnTerrain() {
    const stoneCount = 100; // Adjust the number of stones as needed

    for (let i = 0; i < stoneCount; i++) {
        // Generate random positions for stones within the terrain bounds
        const randomX = Math.random() * 2000 - 1000;
        const randomZ = Math.random() * 2000 - 1000;
        const terrainHeight = getTerrainHeightAt(randomX, randomZ, terrain);
        const randomY = terrainHeight + 1; // Adjust the height above the terrain

        // Generate random size for the stone (adjust the range as needed)
        const randomSize = Math.random() * 5 + 2;

        const stone = createStone(randomX, randomY, randomZ, randomSize);
        stones.push(stone);
        scene.add(stone);
    }
}

export function removeTree(tree) {
    // Remove the tree from the scene
    for (let i = 0; i < trees.length; i++) {
        if (tree.position.x === trees[i].position.x && tree.position.y === trees[i].position.y && tree.position.z === trees[i].position.z) {
            trees.splice(i, 1);
            break;
        }
    }
    scene.remove(tree);
    //remove tree from trees

    // Remove the bounding box from the array
    const index = boundingBoxes.indexOf(tree.userData.boundingBox);
    boundingBoxes.splice(index, 1);
}

export function removeStone(stone) {
    // Remove the stone from the scene
    for (let i = 0; i < stones.length; i++) {
        if (stone.position.x === stones[i].position.x && stone.position.y === stones[i].position.y && stone.position.z === stones[i].position.z) {
            stones.splice(i, 1);
            break;
        }
    }
    scene.remove(stone);

    // Remove the bounding box from the array
    const index = boundingBoxes.indexOf(stone.userData.boundingBox);
    boundingBoxes.splice(index, 1);
}
// Initially hide the buttons
applyButton.style.display = 'none';
cancelButton.style.display = 'none';
infoBox.style.display = 'none';


applyButton.addEventListener('click', windmill.finalizeWindmillPlacement);
cancelButton.addEventListener('click', windmill.cancelWindmillPlacement);


// Listen for arrow key presses to rotate the temporary windmill
window.addEventListener('keydown', windmill.moveTempWindmill, false);

window.addEventListener('contextmenu', listeners.rightClick, false);

window.addEventListener('mousemove', listeners.onMouseMove, false);

window.addEventListener('mousedown', listeners.moveObject, false);
window.addEventListener('mouseup', listeners.onMouseUp, false);
window.addEventListener('keydown', listeners.detailedMove, false);





///////////////////////////////





///////CAMERA//////////////

// Set initial camera position
camera.position.y = 300;
camera.position.z = 200;

// Add first-person control to the camera
export const controls = new FirstPersonControls(camera, renderer.domElement);
controls.movementSpeed = 1; //1
controls.lookSpeed = 0.0006 //0.0006

export const raycaster = new THREE.Raycaster();
export const mouse = new THREE.Vector2();





// Adjust camera and renderer on window resize
window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});



// Create a Group for Cubes
const cubeGroup = new THREE.Group();
cubeGroup.visible = false;
scene.add(cubeGroup);
const cubeSize = 50;
// Modify the createCube function to set the bottom of the cube at the given y-coordinate
function createCube(x, z, bottomY) {
    const cubeHeight = cubeSize; // Height of the cube
    const cubeGeometry = new THREE.BoxGeometry(cubeSize, cubeHeight, cubeSize);

    // Update material to wireframe
    const cubeMaterial = new THREE.MeshBasicMaterial({
        //color: 0xff0000, // Red color for visibility
        transparent: true, // Enable transparency
        opacity: 1.0, // Set the opacity value (adjust as needed)
        depthWrite: false, // Disable writing to the depth buffer
        wireframe: false // Set wireframe to true
    });

    const cube = new THREE.Mesh(cubeGeometry, cubeMaterial);
    cube.position.set(x, bottomY + cubeHeight / 2, z); // Set cube bottom to the given y-coordinate
    return cube;
}

// Terrain dimensions
const terrainWidth = 2000; // Example width of your terrain
const terrainHeight = 2000; // Example height of your terrain

// Cube size and grid dimensions

const gridDimensionX = terrainWidth / cubeSize; // Calculate number of cubes along X-axis based on terrain size
const gridDimensionZ = terrainHeight / cubeSize; // Calculate number of cubes along Z-axis based on terrain size

// Offset to align the cubes with the terrain
const offsetX = -terrainWidth / 2;
const offsetZ = -terrainHeight / 2;
const numberOfLayers = 3; // For example, 3 layers


// Generate Cubes based on the terrain height
// Adjusted loop to generate cubes in multiple layers
for (let i = 0; i < gridDimensionX; i++) {
    for (let j = 0; j < gridDimensionZ; j++) {
        const x = offsetX + i * cubeSize;
        const z = offsetZ + j * cubeSize;

        // Get the bottom y-coordinate of the first layer based on the terrain
        let bottomY = getTerrainHeightAt(x, z, terrain);

        for (let layer = 0; layer < numberOfLayers; layer++) {
            // Create a cube for each layer
            const cube = createCube(x, z, bottomY);
            cubeGroup.add(cube);

            // Update the bottomY for the next layer
            bottomY += cubeSize; // Stack the next cube right above the previous one
        }
    }
}


///cubes properties
const density = Math.random(); // Random constant density for all cubes
const maxTemperature = 150; // Maximum temperature, for example


// Toggle Visibility with 'T' Key
window.addEventListener('keydown', function (event) {
    if (event.key === 't' || event.key === 'T') {
        cubeGroup.visible = !cubeGroup.visible; // Toggle visibility
    }
});


// Initialize cube properties and neighbors
export const cubeNeighbors = {};



for (let i = 0; i < gridDimensionX; i++) {
    for (let j = 0; j < gridDimensionZ; j++) {
        for (let k = 0; k < numberOfLayers; k++) {
            const x = offsetX + i * cubeSize;
            const z = offsetZ + j * cubeSize;
            const y = getTerrainHeightAt(x, z, terrain) + k * cubeSize;

            const cube = createCube(x, z, y);
            cubeGroup.add(cube);


            // Initialize properties with more varied random velocity
            // Generate a more varied random velocity
            const velocity = new THREE.Vector3(
                Math.random() * 2 - 1, // Range -1 to 1
                Math.random() * 2 - 1,
                Math.random() * 2 - 1
            );

            const pressure = new THREE.Vector3(
                Math.random() * 2 - 1, // Range -1 to 1
                Math.random() * 2 - 1,
                Math.random() * 2 - 1
            );

            // Initialize properties
            const height = cube.position.y;
            cube.properties = {
                pressure: 0, // Initial pressure
                velocity: velocity, // Random 3D initial velocity
                temperature: maxTemperature * (height / terrainHeight) // Temperature based on height
            };

            // Store cube index and neighbors
            const index = `${i}-${j}-${k}`;
            cubeNeighbors[index] = {
                cube: cube,
                neighbors: getNeighborIndices(i, j, k, gridDimensionX, gridDimensionZ, numberOfLayers)
            };
        }
    }
}

function getNeighborIndices(i, j, k, dimX, dimZ, layers) {
    const neighbors = [];
    for (let di = -1; di <= 1; di++) {
        for (let dj = -1; dj <= 1; dj++) {
            for (let dk = -1; dk <= 1; dk++) {
                if (di === 0 && dj === 0 && dk === 0) continue; // Skip the cube itself
                const ni = i + di;
                const nj = j + dj;
                const nk = k + dk;
                if (ni >= 0 && ni < dimX && nj >= 0 && nj < dimZ && nk >= 0 && nk < layers) {
                    neighbors.push(`${ni}-${nj}-${nk}`);
                }
            }
        }
    }
    return neighbors;
}
////////////////////



//console.log("Cubes created: " + cubeGroup.children.length); // Debugging log



function updateCubeProperties() {


    for (const [index, data] of Object.entries(cubeNeighbors)) {
        const cube = data.cube;

        // Calculate average velocity of neighbors
        let avgVelocity = new THREE.Vector3();
        let neighborCount = 0;
        for (const neighborIndex of data.neighbors) {
            const neighborData = cubeNeighbors[neighborIndex];
            if (neighborData && neighborData.cube) {
                avgVelocity.add(neighborData.cube.properties.velocity);
                neighborCount++;
            }
        }

        if (neighborCount > 0) {
            avgVelocity.divideScalar(neighborCount);

            // Update cube velocity based on neighbors and other rules
            //cube.properties.velocity.lerp(avgVelocity, 0.5); // Blend current velocity with average

            // Solve for pressure using SIMPLE algorithm
            const pressureGradient = computePressureGradient(cube, data.neighbors);
            const pressureCorrection = pressureGradient.multiplyScalar(0.1); // Adjust the scaling factor as needed
            cube.properties.pressure += pressureCorrection.y; // Apply pressure correction

            // Update velocity based on pressure and temperature gradients
            const velocityUpdate = computeVelocityUpdate(cube, data.neighbors);
            cube.properties.velocity.add(velocityUpdate);
        }



        updateCubeColor(cube);
    }
}



function computePressureGradient(cube, neighbors) {
    const gradient = new THREE.Vector3();

    var pressureDifference, relativePosition;

    for (const neighborIndex of neighbors) {
        const neighborData = cubeNeighbors[neighborIndex];
        if (neighborData && neighborData.cube) {
            pressureDifference = cube.properties.pressure - neighborData.cube.properties.pressure;
            relativePosition = neighborData.cube.position.clone().sub(cube.position);


            gradient.addScaledVector(relativePosition, pressureDifference);
        }
    }

    //console.log(relativePosition, pressureDifference );
    return gradient;
}




function computeVelocityUpdate(cube, neighbors) {
    const velocityUpdate = new THREE.Vector3();

    // You may need to adjust the constants based on your simulation
    const density = 0.2; // Adjust as needed
    const viscosity = 0.2; // Adjust as needed

    for (const neighborIndex of neighbors) {
        const neighborData = cubeNeighbors[neighborIndex];
        if (neighborData && neighborData.cube) {
            const velocityDifference = cube.properties.velocity.clone().sub(neighborData.cube.properties.velocity);
            const pressureGradient = computePressureGradient(cube, [neighborIndex]);
            const temperatureGradient = computeTemperatureGradient(cube, [neighborIndex]);



            // Update velocity based on pressure and temperature gradients
            velocityUpdate.add(velocityDifference.multiplyScalar(-density * viscosity));
            velocityUpdate.add(pressureGradient.multiplyScalar(density));
            velocityUpdate.add(temperatureGradient.multiplyScalar(0.0001));
        }
    }

    // console.log(velocityUpdate);
    return velocityUpdate;
}



function computeTemperatureGradient(cube, neighbors) {

    // For simplicity assume a constant temperature gradient 
    const temperatureGradient = new THREE.Vector3(0, -0.01, 0); // Adjust as needed
    return temperatureGradient;
}

function updateTemperature(cube) {

    // For simplicity, assume a constant temperature update
    const temperatureUpdate = 0.01; // Adjust as needed
    return cube.properties.temperature + temperatureUpdate;
}
let isCameraLocked = false;

// Question Flag
const infoBoxPause = document.getElementById('infoBoxPause');


// Listen for keydown events
window.addEventListener('keydown', function (event) {
    if (event.key === 'p' || event.key === 'P') {
        isCameraLocked = !isCameraLocked; // Toggle the camera lock state
        updateInfoBoxPause();
    }
    else if (event.key === 'c' || event.key === 'C') {
        changeMaterials();
    }
});

// Update the info box based on the camera lock state for paused state
function updateInfoBoxPause() {
    if (isCameraLocked) {
        infoBoxPause.innerHTML = 'Camera locked. Press \'P\' to unlock and move.';
        infoBoxPause.style.display = 'block'; // Show the info box
    } else {
        infoBoxPause.style.display = 'none'; // Hide the info box
    }
}

// Question Flag
const questionFlag = document.getElementById('questionFlag');

// Guide
const guide = document.getElementById('guide');

// Listen for click events on the question flag
questionFlag.addEventListener('click', function () {
    // Show or hide the guide based on its current display state
    guide.style.display = guide.style.display === 'none' ? 'block' : 'none';
});

// Listen for click events on the question flag
guide.addEventListener('click', function () {
    // Show or hide the guide based on its current display state
    guide.style.display = guide.style.display === 'none' ? 'block' : 'none';
});

function updateCubeColor(cube) {
    // Use the absolute values of velocity components to influence the color
    const v = cube.properties.velocity;
    cube.material.color.setRGB(Math.abs(v.x), Math.abs(v.y), Math.abs(v.z));
}

let lastUpdateTime = Date.now();

const updateInterval = 1500;

// Define the animation function
const animate = () => {
    requestAnimationFrame(animate);
    lmat = m4.lookAt(sun.position.toArray(), [0, 0, 0], [0, 1, 0]);
    negativeSpotLight = [-lmat[8], -lmat[9], -lmat[10]];
    // Correct rotation around the Y-axis
    windmill.windmills.forEach(obj => {
        let closestCube = null;
        let closestDistance = 100000;
        //take from cubeNeighbors
        for (const [index, data] of Object.entries(cubeNeighbors)) {
            const cube = data.cube;
            const distance = cube.position.distanceTo(obj.base.position);
            if (distance < closestDistance) {
                closestDistance = distance;
                closestCube = cube;
            }
        }
        obj.closestCube = closestCube;
        obj.velo = obj.closestCube.properties.velocity;
        obj.rotationSpeed = windmill.calculateDirection(obj.velo, obj.base) * windmill.calculateRotationSpeed(obj.velo, obj.base);
        obj.blade.rotation.x += obj.rotationSpeed;
        battery.updateTotalEnergy(Math.abs(obj.rotationSpeed));
    });

    battery.updateBatteryLevels();


    const currentTime = Date.now();
    if (currentTime - lastUpdateTime > updateInterval) {
        updateCubeProperties();
        lastUpdateTime = currentTime;
    }
    // Rotate and move the sun around the scenes
    sun.rotation.y += 0.001;
    sun.position.x = 4500 * Math.cos(sun.rotation.y + Math.PI / 2);
    sun.position.y = 4500 * Math.sin(sun.rotation.y + Math.PI / 2);
    spotLight.position.set(sun.position.x, sun.position.y, 0);
    spotLight.rotation.set(sun.rotation.x, sun.rotation.y, sun.rotation.z);


    updateInfoBoxPause();
    // Update controls and render the scene
    if (!isCameraLocked) {
        // Update controls and render the scene
        controls.update(1);
    }

    if (smashDirection) {
        smash += 0.01;
        if (smash >= 1) {
            smashDirection = false;
        }
    }
    else {
        smash -= 0.05;
        if (smash <= 0) {
            smashDirection = true;
        }
    }
    windmillStarterMaterial.uniforms.time.value += 0.001;
    windmillStarterMaterial.uniforms.smash.value = smash;
    grassToonMaterial.uniforms.lightDir.value = negativeSpotLight;
    snowToonMaterial.uniforms.lightDir.value = negativeSpotLight;
    dirtToonMaterial.uniforms.lightDir.value = negativeSpotLight;
    listeners.dragObject();
    renderer.render(scene, camera);

};

// Call the function to place stones on the terrain
placeStonesOnTerrain();


// Call the function to place trees on the terrain
placeTreesOnTerrain();

//click event listener

// Start the animation loop
boundingBoxes.forEach(box => box.visible = false);


animate();