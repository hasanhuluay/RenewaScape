import * as THREE from 'three';
import { ImprovedNoise } from 'three/addons/math/ImprovedNoise.js';

export class Terrain {
    constructor(game) {
        this.game = game;
        this.mesh = null;
        this.size = 156;
        this.scale = 0.06;
        this.data = new Uint8Array(this.size * this.size);
    }

    async init() {
        const textureLoader = this.game.resources.textureLoader;

        // Load Textures
        const [grass, snow, dirt, grassBump, snowBump, dirtBump] = await Promise.all([
            this.game.resources.loadTexture('./textures/grass.jpg'),
            this.game.resources.loadTexture('./textures/snow.jpg'),
            this.game.resources.loadTexture('./textures/dirt.jpg'),
            this.game.resources.loadTexture('./textures/grass_bump.jpg'),
            this.game.resources.loadTexture('./textures/snow_bump.jpg'),
            this.game.resources.loadTexture('./textures/dirt_bump.jpg')
        ]);

        // Configure Textures
        [grassBump, dirtBump].forEach(t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(10, 10); });
        snowBump.wrapS = snowBump.wrapT = THREE.RepeatWrapping; snowBump.repeat.set(20, 20);

        // Materials
        const grassMaterial = new THREE.MeshPhongMaterial({
            map: grass, bumpMap: grassBump, bumpScale: 1, shininess: 30, specular: 0x88ff88, color: 0x30da00, side: THREE.DoubleSide
        });
        const dirtMaterial = new THREE.MeshPhongMaterial({
            map: dirt, bumpMap: dirtBump, bumpScale: 1, shininess: 20, specular: 0x664c33, color: 0x9b7513, side: THREE.DoubleSide
        });
        const snowMaterial = new THREE.MeshPhongMaterial({
            map: snow, bumpMap: snowBump, bumpScale: 1, shininess: 80, specular: 0xffffff, color: 0xffffff, side: THREE.DoubleSide
        });

        this.materials = [grassMaterial, snowMaterial, dirtMaterial];

        this.generate(this.materials);
    }

    generate(materials) {
        // Perlin Noise Generation
        const perlin = new ImprovedNoise();
        const seed = Math.random();
        for (let i = 0; i < this.size; i++) {
            for (let j = 0; j < this.size; j++) {
                const value = perlin.noise(i * this.scale + seed, j * this.scale + seed, seed) * 128 + 128;
                this.data[i * this.size + j] = value;
            }
        }

        // Geometry Construction
        const geometry = new THREE.PlaneGeometry(2000, 2000, this.size - 1, this.size - 1);
        geometry.rotateX(-Math.PI / 2);

        const positionAttribute = geometry.getAttribute('position');
        const indexAttribute = geometry.getIndex();

        // Height Application & Texture Splatting Logic
        const grassArea = [], snowArea = [], dirtArea = [];

        for (let i = 0; i < positionAttribute.array.length; i += 3) {
            const y = this.data[i / 3] * 0.5;
            positionAttribute.array[i + 1] = y;

            const idx = i / 3;
            if (y > 95) snowArea.push(idx);
            else if (y > 50) grassArea.push(idx);
            else dirtArea.push(idx);
        }

        // Face Material Grouping (Complex logic from main_legacy.js)
        const grassAreaIndex = [], snowAreaIndex = [], dirtAreaIndex = [];

        for (let i = 0; i < indexAttribute.array.length; i += 3) {
            let grassCount = 0, snowCount = 0;
            const indices = [indexAttribute.array[i], indexAttribute.array[i + 1], indexAttribute.array[i + 2]];

            indices.forEach(idx => {
                if (grassArea.includes(idx)) grassCount++;
                else if (snowArea.includes(idx)) snowCount++;
            });

            if (grassCount >= 2) grassAreaIndex.push(i);
            else if (snowCount >= 2) snowAreaIndex.push(i);
            else dirtAreaIndex.push(i);
        }

        this._createGroups(geometry, grassAreaIndex, 0);
        this._createGroups(geometry, snowAreaIndex, 1);
        this._createGroups(geometry, dirtAreaIndex, 2);

        this.mesh = new THREE.Mesh(geometry, materials);
        this.mesh.receiveShadow = true;
        this.mesh.castShadow = true;
    }

    _createGroups(geometry, areaIndices, materialIndex) {
        if (areaIndices.length === 0) return;

        let combo = 1;
        let lastIndex = -3;
        let starter = 0;

        for (let i = 0; i < areaIndices.length; i++) {
            if (areaIndices[i] === lastIndex + 3) {
                combo++;
            } else {
                if (i > 0) geometry.addGroup(areaIndices[starter], 3 * combo, materialIndex);
                starter = i;
                combo = 1;
            }
            if (i === areaIndices.length - 1) {
                geometry.addGroup(areaIndices[starter], 3 * combo, materialIndex);
            }
            lastIndex = areaIndices[i];
        }
    }

    getHeightAt(x, z) {
        const position = this.mesh.position;
        const width = this.mesh.geometry.parameters.width;
        const height = this.mesh.geometry.parameters.height;
        const size = this.mesh.geometry.parameters.widthSegments + 1;

        const normalizedX = (x - (position.x - width / 2)) / width;
        const normalizedZ = (z - (position.z - height / 2)) / height;

        if (normalizedX < 0 || normalizedX > 1 || normalizedZ < 0 || normalizedZ > 1) return 0;

        const pixelX = Math.floor(normalizedX * size);
        const pixelZ = Math.floor(normalizedZ * size);

        // Safety check for array bounds
        if (pixelX >= size || pixelZ >= size) return 0;

        const index = (pixelZ * size + pixelX);
        return this.data[index] * 0.5; // Scale factor matches generation
    }
}
