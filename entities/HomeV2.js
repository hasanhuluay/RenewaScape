import * as THREE from 'three';
import { Entity } from './Entity.js';

export class Home extends Entity {
    constructor(game) {
        super(game);
        this.lightOn = true;
        this.base = new THREE.Group();
        this.mesh.add(this.base); // Add base to Entity mesh (Group)

    }

    async init() {
        console.log("Home: Init (v1.4 - Windmill Logic + Hierarchy Fix)");
        const [obj, onTex, offTex] = await Promise.all([
            this.game.resources.loadModel('./models/home/farmhouse_obj.obj'),
            this.game.resources.loadTexture('./models/home/onLightTexture.jpg'),
            this.game.resources.loadTexture('./models/home/FarmhouseTexture.jpg')
        ]);

        this.onTex = onTex;
        this.offTex = offTex;

        this._applyTexture(this.lightOn ? this.onTex : this.offTex, obj);

        // Windmill-Style Logic:
        // 1. Calculate Bounding Box
        const box = new THREE.Box3().setFromObject(obj);
        const center = box.getCenter(new THREE.Vector3());

        // 2. Alignment
        // Shift X/Z to center.
        // Shift Y to align bottom to 0. 
        obj.position.set(-center.x, -box.min.y, -center.z);

        this.base.add(obj);
        console.log("Home: Aligned Bottom to 0. Box Range Y:", box.min.y, "to", box.max.y, " -> Shifted by", -box.min.y);
    }

    setLight(isOn) {
        if (this.lightOn === isOn) return;
        this.lightOn = isOn;
        this._applyTexture(isOn ? this.onTex : this.offTex, this.base);
    }

    _applyTexture(tex, node) {
        node.traverse(child => {
            if (child.isMesh) {
                child.material.map = tex;
                child.material.needsUpdate = true;
            }
        });
    }
}
