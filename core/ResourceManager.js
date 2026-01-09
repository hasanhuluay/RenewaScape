import * as THREE from 'three';
import { OBJLoader } from 'three/addons/loaders/OBJLoader.js';

export class ResourceManager {
    constructor() {
        this.textureLoader = new THREE.TextureLoader();
        this.objLoader = new OBJLoader();
        this.textures = new Map();
        this.models = new Map();
    }

    loadTexture(path) {
        if (this.textures.has(path)) {
            return Promise.resolve(this.textures.get(path));
        }

        return new Promise((resolve, reject) => {
            this.textureLoader.load(
                path,
                (texture) => {
                    this.textures.set(path, texture);
                    resolve(texture);
                },
                undefined,
                (err) => reject(err)
            );
        });
    }

    loadModel(path) {
        if (this.models.has(path)) {
            return Promise.resolve(this.models.get(path).clone());
        }

        return new Promise((resolve, reject) => {
            this.objLoader.load(
                path,
                (model) => {
                    this.models.set(path, model);
                    resolve(model.clone()); // Return a clone so the cached one stays pure
                },
                undefined,
                (err) => reject(err)
            );
        });
    }

    getTexture(path) {
        return this.textures.get(path);
    }
}
