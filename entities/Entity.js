import * as THREE from 'three';

export class Entity {
    constructor(game) {
        this.game = game;
        this.mesh = new THREE.Group();
        this.position = this.mesh.position;
        this.boundingBox = null;
        this.isDead = false;
    }

    // Called once after instantiation
    async init() {
        // Override me
    }

    // Called every frame
    update(delta) {
        // Override me
    }

    destroy() {
        this.isDead = true;
        if (this.mesh.parent) {
            this.mesh.parent.remove(this.mesh);
        }
        // Cleanup physics/bounding boxes if needed
    }
}
