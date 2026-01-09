import { World } from '../world/World.js';
import { EconomySystem } from '../systems/EconomySystem.js';
import { Windmill } from '../entities/Windmill.js';
import { Battery } from '../entities/BatteryV2.js';
import { Home } from '../entities/HomeV2.js';
import { InputManager } from './InputManager.js';
import { ResourceManager } from './ResourceManager.js';
import { UIManager } from '../systems/UIManager.js';
import { InteractionSystem } from '../systems/InteractionSystemV3.js';
import { FirstPersonControls } from 'three/addons/controls/FirstPersonControls.js';
import * as THREE from 'three';

/**
 * Main Game class - orchestrates scene, camera, controls, and all systems.
 */
export class Game {
    constructor() {
        this.container = document.body;
        this.input = new InputManager();
        this.resources = new ResourceManager();
        this.clock = new THREE.Clock();

        this.scene = new THREE.Scene();
        this.camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 10000);
        this.camera.position.set(0, 300, 200);

        this.renderer = new THREE.WebGLRenderer({ antialias: true });
        this.controls = null;
        this.world = new World(this);
        this.economy = new EconomySystem(this);
        this.ui = new UIManager(this);
        this.interaction = new InteractionSystem(this);

        this._initRenderer();
        this.isRunning = false;
        this._animate = this._animate.bind(this);
    }

    _initRenderer() {
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.container.appendChild(this.renderer.domElement);

        window.addEventListener('resize', () => {
            this.camera.aspect = window.innerWidth / window.innerHeight;
            this.camera.updateProjectionMatrix();
            this.renderer.setSize(window.innerWidth, window.innerHeight);
            if (this.controls) this.controls.handleResize();
        });
    }

    async start() {
        console.log("Game: Initializing...");

        // First-person camera controls
        this.controls = new FirstPersonControls(this.camera, this.renderer.domElement);
        this.controls.movementSpeed = 300;
        this.controls.lookSpeed = 0.1;
        this.controls.lookVertical = true;
        this.controls.constrainVertical = false;

        await this.world.init();

        this.isRunning = true;
        this._animate();
        console.log("Game: Started");
    }

    _animate() {
        if (!this.isRunning) return;

        const delta = this.clock.getDelta();
        requestAnimationFrame(this._animate);

        // Update controls only when enabled
        if (this.controls && this.controls.enabled) {
            this.controls.update(delta);
        }

        // Update systems
        this.economy.update(delta);
        this.interaction.update(delta);

        // Update entities
        this.world.windField.update(delta);
        this.economy.windmills.forEach(w => w.update(delta));
        this.economy.batteries.forEach(b => b.update(delta));
        this.economy.homes.forEach(h => h.update(delta));

        // Toggle wind field visibility with T key
        if (this.input.isKeyDown('t') || this.input.isKeyDown('T')) {
            if (!this._tKeyLock) {
                this.world.windField.toggleVisibility();
                this._tKeyLock = true;
            }
        } else {
            this._tKeyLock = false;
        }

        this.renderer.render(this.scene, this.camera);
    }

    confirmPlacement() { this.interaction.confirmPlacement(); }
    cancelPlacement() { this.interaction.cancelPlacement(); }

    /** Recreate controls to clear internal state after context menu interactions */
    resetControls() {
        if (this.controls) this.controls.dispose();
        this.controls = new FirstPersonControls(this.camera, this.renderer.domElement);
        this.controls.movementSpeed = 300;
        this.controls.lookSpeed = 0.1;
        this.controls.lookVertical = true;
        this.controls.constrainVertical = false;
        this.clock.getDelta(); // Clear accumulated time
    }
}
