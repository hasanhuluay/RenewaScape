import * as THREE from 'three';
import { Terrain } from './Terrain.js';
import { WindField } from '../entities/WindField.js';
import { Tree } from '../entities/Tree.js';
import { Stone } from '../entities/Stone.js';
import * as Shaders from '../core/Shaders.js';

export class World {
    constructor(game) {
        this.game = game;
        this.scene = game.scene;
        this.terrain = new Terrain(game);
        this.windField = new WindField(game);
        this.trees = [];
        this.stones = [];
        this.sun = null;
        this.skybox = null;
    }

    async init() {
        // Init Terrain
        await this.terrain.init();
        this.scene.add(this.terrain.mesh);

        // Init WindField
        await this.windField.init();
        this.scene.add(this.windField.mesh);

        // Init Environment (Skybox, Sun, Lights)
        await this._initEnvironment();

        // Generate Trees and Stones
        await this._generateVegetation();
    }

    async _initEnvironment() {
        const textureLoader = this.game.resources.textureLoader;
        const cubeLoader = new THREE.CubeTextureLoader();
        cubeLoader.setPath('./textures/skybox/');

        // Load Skybox Textures
        // We can't easily await CubeTextureLoader in the same way without a wrapper in ResourceManager, 
        // but for now standard load is fine or we can wrap it.
        // Let's use a Promise wrapper here locally or assume it loads fast.

        const textureCube = await new Promise(resolve => {
            cubeLoader.load(['ft.png', 'bk.png', 'up.png', 'dn.png', 'rt.png', 'lf.png'], resolve);
        });

        const sunTexture = await this.game.resources.loadTexture('./textures/sun.png');

        // Skybox
        const skyboxMaterial = new THREE.ShaderMaterial({
            side: THREE.BackSide,
            uniforms: {
                cubemap: { value: textureCube }
            },
            vertexShader: Shaders.vsSourceSkybox,
            fragmentShader: Shaders.fsSourceSkybox
        });
        this.skybox = new THREE.Mesh(new THREE.OctahedronGeometry(5000, 5), skyboxMaterial);
        this.scene.add(this.skybox);

        // Sun
        const sunGeometry = new THREE.PlaneGeometry(2000, 2000, 1, 1);
        const sunMaterial = new THREE.MeshBasicMaterial({ map: sunTexture, transparent: true, opacity: 1, side: THREE.DoubleSide });
        this.sun = new THREE.Mesh(sunGeometry, sunMaterial);
        this.sun.rotation.x = Math.PI / 2;
        this.sun.position.set(0, 4500, 0);
        this.scene.add(this.sun);

        // Lights
        const ambientLight = new THREE.AmbientLight(0xffffff, 1);
        this.scene.add(ambientLight);

        const spotLight = new THREE.SpotLight(0xffff66, 1);
        spotLight.position.set(0, 4500, 0);
        spotLight.power = 10000000;
        spotLight.angle = Math.PI / 4;
        spotLight.distance = 10000;
        this.scene.add(spotLight);

        const spotLight2 = new THREE.SpotLight(0xffffff, 1);
        spotLight2.position.set(0, 4500, 0);
        spotLight2.power = 10000000;
        spotLight2.angle = Math.PI / 4;
        spotLight2.distance = 10000;
        spotLight2.distance = 10000;
        this.scene.add(spotLight2);
    }

    async _generateVegetation() {
        const treeCount = 50;
        const stoneCount = 30;
        const range = 2000;
        const halfRange = range / 2;

        const raycaster = new THREE.Raycaster();
        const down = new THREE.Vector3(0, -1, 0);

        const placeEntity = async (EntityClass, list) => {
            const x = (Math.random() * range) - halfRange;
            const z = (Math.random() * range) - halfRange;

            // Raycast to find height
            raycaster.set(new THREE.Vector3(x, 1000, z), down);
            const intersects = raycaster.intersectObject(this.terrain.mesh);

            let y = 0;
            if (intersects.length > 0) {
                y = intersects[0].point.y;
            } else {
                // If we missed the terrain (e.g. hole or edge), skip or use 0
                // console.warn("Vegetation missed terrain at", x, z);
            }

            const entity = new EntityClass(this.game);
            await entity.init();
            entity.position.set(x, y, z);
            this.scene.add(entity.mesh);
            list.push(entity);
        };

        for (let i = 0; i < treeCount; i++) await placeEntity(Tree, this.trees);
        for (let i = 0; i < stoneCount; i++) await placeEntity(Stone, this.stones);
    }

    removeTree(tree) {
        const idx = this.trees.indexOf(tree);
        if (idx !== -1) this.trees.splice(idx, 1);
        tree.destroy();
    }

    removeStone(stone) {
        const idx = this.stones.indexOf(stone);
        if (idx !== -1) this.stones.splice(idx, 1);
        stone.destroy();
    }
}
