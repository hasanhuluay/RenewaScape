import * as THREE from 'three';
import { Windmill } from '../entities/Windmill.js';
import { Home } from '../entities/HomeV2.js';
import { Battery } from '../entities/BatteryV2.js';

/**
 * InteractionSystem - handles right-click context menus, entity spawning, and windmill placement.
 */
export class InteractionSystem {
    constructor(game) {
        this.game = game;
        this.raycaster = new THREE.Raycaster();
        this.mouse = new THREE.Vector2();
        this.isPlacing = false;
        this.ghostWindmill = null;

        this.game.input.onMouseDown = this.onMouseDown.bind(this);
        this.game.input.setRightClickHandler(this.onRightClick.bind(this));
    }

    update(delta) {
        // Rotate ghost windmill with arrow keys during placement
        if (this.isPlacing && this.ghostWindmill) {
            const speed = 2.0 * delta;
            if (this.game.input.isKeyDown('ArrowLeft')) this.ghostWindmill.mesh.rotation.y += speed;
            if (this.game.input.isKeyDown('ArrowRight')) this.ghostWindmill.mesh.rotation.y -= speed;
        }
    }

    onMouseDown(event) {
        if (event.button !== 0 || this.isPlacing) return;
    }

    onRightClick(event) {
        if (this.isPlacing) return;

        const ndc = this.game.input.getMouseNDC();
        this.raycaster.setFromCamera(ndc, this.game.camera);

        // Check entities first
        const candidates = [
            ...this.game.economy.windmills.map(w => w.mesh),
            ...this.game.economy.batteries.map(b => b.mesh),
            ...this.game.economy.homes.map(h => h.mesh),
            ...(this.game.world.trees || []).map(t => t.mesh),
            ...(this.game.world.stones || []).map(s => s.mesh)
        ].filter(m => m);

        const hits = this.raycaster.intersectObjects(candidates, true);

        if (hits.length > 0) {
            let obj = hits[0].object;
            while (obj.parent && obj.parent !== this.game.scene) {
                if (obj.userData?.entity || obj.userData?.type) break;
                obj = obj.parent;
            }

            const entity = obj.userData.entity;
            const type = obj.userData.type;
            const items = [];

            if (entity instanceof Windmill || type === 'windmill') {
                items.push({ label: 'Delete', action: () => this.game.economy.removeEntity(entity) });
            } else if (entity instanceof Battery) {
                items.push({ label: 'Delete', action: () => this.game.economy.removeEntity(entity) });
            } else if (entity instanceof Home) {
                items.push({ label: 'Delete', action: () => this.game.economy.removeEntity(entity) });
                items.push({ label: 'On Light', action: () => entity.setLight(true) });
                items.push({ label: 'Off Light', action: () => entity.setLight(false) });
            } else if (type === 'tree') {
                items.push({ label: 'Delete', action: () => this.game.world.removeTree(entity) });
            } else if (type === 'stone') {
                items.push({ label: 'Delete', action: () => this.game.world.removeStone(entity) });
            }

            items.push({ label: 'Cancel', action: () => { } });
            if (items.length > 1) {
                this.game.ui.showContextMenu(event.clientX, event.clientY, items);
                return;
            }
        }

        // Check terrain for spawning
        const terrainMesh = this.game.world.terrain.mesh;
        if (terrainMesh) {
            const terrainHits = this.raycaster.intersectObject(terrainMesh);
            if (terrainHits.length > 0) {
                const point = terrainHits[0].point;
                this.game.ui.showContextMenu(event.clientX, event.clientY, [
                    { label: 'Add Home', action: () => this.spawnEntity('home', point) },
                    { label: 'Add Battery', action: () => this.spawnEntity('battery', point) },
                    { label: 'Add Windmill', action: () => this.startPlacement(point) },
                    { label: 'Cancel', action: () => { } }
                ]);
            }
        }
    }

    async spawnEntity(type, point) {
        if (!point) return;

        try {
            if (type === 'home') {
                const home = new Home(this.game);
                await home.init();
                home.position.copy(point);
                this.game.scene.add(home.mesh);
                this.game.economy.addHome(home);
            } else if (type === 'battery') {
                const battery = new Battery(this.game);
                await battery.init();
                battery.position.copy(point);
                this.game.scene.add(battery.mesh);
                this.game.economy.addBattery(battery);
            }
            this.game.clock.getDelta(); // Prevent camera drift
        } catch (e) {
            console.error(`Failed to spawn ${type}:`, e);
        }
    }

    async startPlacement(point) {
        this.isPlacing = true;
        this.game.controls.enabled = false;

        this.ghostWindmill = new Windmill(this.game);
        await this.ghostWindmill.init();
        this.ghostWindmill.position.copy(point);
        this.game.scene.add(this.ghostWindmill.mesh);

        this.game.ui.showPlacementUI(this.ghostWindmill);
    }

    confirmPlacement() {
        if (!this.ghostWindmill) return;
        this.ghostWindmill.finalizePlacement();
        this.game.economy.addWindmill(this.ghostWindmill);
        this.resetState();
    }

    cancelPlacement() {
        if (this.ghostWindmill) {
            this.game.scene.remove(this.ghostWindmill.mesh);
            this.ghostWindmill = null;
        }
        this.resetState();
    }

    resetState() {
        this.isPlacing = false;
        this.ghostWindmill = null;
        this.game.resetControls();
        this.game.ui.hidePlacementUI();
    }
}
