import * as THREE from 'three';
import { Entity } from './Entity.js';

export class Tree extends Entity {
    constructor(game) {
        super(game);
        this.base = new THREE.Mesh();
        this.mesh = this.base;
        this.mesh.userData.type = 'tree';
        this.mesh.userData.entity = this; // Link back to entity instance
    }

    async init() {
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

        this.base.add(trunk);
        this.base.add(crown);

        // Bounding box for selection (optional, or rely on mesh bounds)
        // Legacy had explicit bounding boxes. For now, mesh raycast is fine.
    }
}
