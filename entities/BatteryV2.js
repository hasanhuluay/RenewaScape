import * as THREE from 'three';
import { Entity } from './Entity.js';

export class Battery extends Entity {
    constructor(game) {
        super(game);
        this.base = new THREE.Group();
        this.mesh.add(this.base);


        this.segments = [];
        this.capacity = 100;
        this.currentEnergy = 0;
    }

    async init() {
        console.log("Battery: Init (v1.3 - Windmill Logic + DEBUG)");
        const segmentCount = 4;
        const segmentHeight = 5;
        const middleSegmentHeight = 2;
        const scaleFactor = 0.5;

        const gray = new THREE.MeshBasicMaterial({ color: 0x949494 });
        const black = new THREE.MeshBasicMaterial({ color: 0x000000 });

        const wrapper = new THREE.Group();

        // Stack cylinders upwards from Y=0.
        // Cylinder origin is center, so: Y pos = currentHeight + (cylinderHeight / 2)
        let currentHeight = 0;

        for (let i = 0; i < segmentCount; i++) {
            // Main segment
            const h = segmentHeight * scaleFactor; // 2.5
            const geom = new THREE.CylinderGeometry(5, 5, segmentHeight, 32);
            const mat = gray.clone();
            const seg = new THREE.Mesh(geom, mat);
            seg.scale.set(scaleFactor, scaleFactor, scaleFactor);

            // Pos Y = Bottom + HalfHeight
            seg.position.y = currentHeight + (h / 2);

            wrapper.add(seg);
            this.segments.push(seg);

            currentHeight += h;

            // Spacer
            const hS = middleSegmentHeight * scaleFactor; // 1.0
            const geomS = new THREE.CylinderGeometry(5, 5, middleSegmentHeight, 32);
            const matS = black.clone();
            const spacer = new THREE.Mesh(geomS, matS);
            spacer.scale.set(scaleFactor, scaleFactor, scaleFactor);

            spacer.position.y = currentHeight + (hS / 2);

            wrapper.add(spacer);
            currentHeight += hS;
        }

        // Top Cap
        const hC = 1 * scaleFactor;
        const geomC = new THREE.CylinderGeometry(2, 2, 1, 32);
        const cap = new THREE.Mesh(geomC, gray);
        cap.scale.set(scaleFactor, scaleFactor, scaleFactor);
        cap.position.y = currentHeight + (hC / 2);
        wrapper.add(cap);

        this.base.add(wrapper);
    }

    updateEnergy(level) {
        this.currentEnergy = level;
        const percentage = (level / this.capacity) * 100;

        if (percentage <= 0) this._setColors(0x949494, 0);
        else if (percentage <= 25) this._setColors(0xff0000, 1);
        else if (percentage <= 50) this._setColors(0xff6600, 2);
        else if (percentage <= 85) this._setColors(0xffff00, 3);
        else this._setColors(0x00ff00, 4);
    }

    _setColors(colorHex, count) {
        this.segments.forEach((seg, i) => {
            if (i < count) seg.material.color.setHex(colorHex);
            else seg.material.color.setHex(0x949494);
        });
    }
}
