import * as THREE from 'three';
import { Entity } from './Entity.js';

export class Stone extends Entity {
    constructor(game) {
        super(game);
        this.base = new THREE.Mesh();
        this.mesh = this.base;
        this.mesh.userData.type = 'stone';
    }

    async init() {
        const size = Math.random() * 5 + 2;
        const stoneGeometry = new THREE.SphereGeometry(size, 8, 8);
        const stoneMaterial = new THREE.MeshPhongMaterial({ color: 0x808080 });
        const stone = new THREE.Mesh(stoneGeometry, stoneMaterial);
        this.base.add(stone);
    }
}
