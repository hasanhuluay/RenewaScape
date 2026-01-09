import * as THREE from 'three';
import { Entity } from './Entity.js';
import * as Shaders from '../core/Shaders.js';

/**
 * Windmill entity with glazing effect during placement and wind-driven blade rotation.
 */
export class Windmill extends Entity {
    constructor(game) {
        super(game);
        this.base = null;
        this.blade = null;
        this.rotationSpeed = 0;
        this.isTemp = true; // True during placement mode
        this.starterMaterial = null;
        this.baseMaterial = null;
        this.avgY = 0;
        this.avgZ = 0;
    }

    async init() {
        const originalModel = await this.game.resources.loadModel('./models/wind_turbine.obj');

        /**
         * TRICKY: Deep clone both geometry AND material for each windmill instance.
         * 
         * ResourceManager caches the OBJ model, so all windmills share the same geometry.
         * If we modify vertices (below) without cloning, ALL windmills get affected.
         * Similarly, materials must be cloned to avoid shared shader uniform state.
         * 
         * Without this, placing a 2nd windmill would shift the 1st's blades off-screen.
         */
        const model = originalModel.clone();
        model.traverse(child => {
            if (child.geometry) child.geometry = child.geometry.clone();
            if (child.material) child.material = child.material.clone();
        });

        /**
         * TRICKY: Blade rotation pivot fix via vertex manipulation.
         * 
         * The OBJ model has blades positioned at their world coordinates, not centered
         * at (0,0,0). When we rotate blade.rotation.x, Three.js rotates around (0,0,0).
         * 
         * Problem: If blade center is at (0, 50, 10), rotating makes it orbit, not spin.
         * Solution: Move all blade vertex positions so their center IS at (0,0,0),
         *           then position the blade GROUP at the original offset.
         * 
         * Steps:
         * 1. Calculate average Y and Z of all blade vertices (the geometric center).
         * 2. Subtract that average from every vertex (centers blades at origin).
         * 3. Set blade.position.y/z to the original average (restores visual position).
         * 
         * Now blade.rotation.x spins the blades around their hub, not around world origin.
         */
        const bladeIndices = [2, 3, 4]; // Indices 2,3,4 are the blade meshes in wind_turbine.obj
        let totalPosY = 0, totalY = 0, totalPosZ = 0, totalZ = 0;

        bladeIndices.forEach(idx => {
            const child = model.children[idx];
            if (child && child.geometry) {
                const pos = child.geometry.attributes.position.array;
                for (let i = 0; i < pos.length; i += 3) {
                    totalPosY += pos[i + 1]; totalY++;
                    totalPosZ += pos[i + 2]; totalZ++;
                }
            }
        });

        this.avgY = totalPosY / totalY;
        this.avgZ = totalPosZ / totalZ;

        // Shift all blade vertices so their center is at (0,0,0)
        bladeIndices.forEach(idx => {
            const child = model.children[idx];
            if (child && child.geometry) {
                const pos = child.geometry.attributes.position.array;
                for (let i = 0; i < pos.length; i += 3) {
                    pos[i + 1] -= this.avgY; // Shift Y vertices
                    pos[i + 2] -= this.avgZ; // Shift Z vertices
                }
                child.geometry.attributes.position.needsUpdate = true;
            }
        });

        // Separate base (tower) and blades
        const windTurbineObj = model.clone();
        const windTurbineBlades = model.clone();

        [4, 3, 2].forEach(idx => {
            if (windTurbineObj.children[idx]) windTurbineObj.remove(windTurbineObj.children[idx]);
        });

        for (let i = windTurbineBlades.children.length - 1; i >= 0; i--) {
            if (!bladeIndices.includes(i)) windTurbineBlades.remove(windTurbineBlades.children[i]);
        }

        this.base = windTurbineObj;
        this.blade = windTurbineBlades;
        this.base.scale.set(5, 5, 5);
        this.blade.scale.set(1, 1, 1);

        this.mesh.add(this.base);
        this.base.add(this.blade);
        this.blade.position.y = this.avgY;
        this.blade.position.z = this.avgZ;

        // Glazing material (animated, used during placement)
        this.starterMaterial = new THREE.ShaderMaterial({
            vertexShader: Shaders.starterVertexShader,
            fragmentShader: Shaders.starterFragmentShader,
            uniforms: { time: { value: 0 }, smash: { value: 0 } }
        });

        // Static material (used after placement)
        this.baseMaterial = new THREE.ShaderMaterial({
            vertexShader: Shaders.baseVertexShader,
            fragmentShader: Shaders.baseFragmentShader,
            uniforms: {
                Ka: { value: 1 }, Kd: { value: 1 }, Ks: { value: 1 },
                shininessVal: { value: 51.2 },
                ambientColor: { value: new THREE.Color(0.19225, 0.19225, 0.19225) },
                diffuseColor: { value: new THREE.Color(0.50754, 0.50754, 0.50754) },
                specularColor: { value: new THREE.Color(0.508273, 0.508273, 0.508273) },
                generalLightPos: { value: new THREE.Vector3(0, 4500, 0) },
                generalLightColor: { value: new THREE.Color(0xffffff) },
                sunPos: { value: new THREE.Vector3(0, 4500, 0) },
                sunColor: { value: new THREE.Color(0xffff66) }
            }
        });

        this._applyMaterial(this.starterMaterial);
        this.base.rotation.y = Math.PI / 2;
    }

    _applyMaterial(material) {
        this.base.traverse(o => { if (o.isMesh) o.material = material; });
        this.blade.traverse(o => { if (o.isMesh) o.material = material; });
    }

    /** Switch from glazing to static material after placement confirmed */
    finalizePlacement() {
        this.isTemp = false;
        this._applyMaterial(this.baseMaterial);
    }

    update(delta) {
        // Animate glazing effect during placement
        if (this.isTemp && this.starterMaterial) {
            this.starterMaterial.uniforms.time.value += delta;
            this.starterMaterial.uniforms.smash.value = Math.abs(Math.sin(this.starterMaterial.uniforms.time.value * 2)) * 0.5;
        }

        // Rotate blades based on wind (only after placement)
        if (!this.isTemp && this.blade && this.base) {
            const windField = this.game.world.windField;
            if (windField && windField.getClosestCube) {
                const worldPos = new THREE.Vector3();
                this.base.getWorldPosition(worldPos);
                const closestCube = windField.getClosestCube(worldPos);

                if (closestCube) {
                    const velo = closestCube.velocity;
                    const direction = this._calculateDirection(velo, this.base);
                    const speed = this._calculateRotationSpeed(velo, this.base);
                    this.rotationSpeed = direction * speed;
                    this.blade.rotation.x += this.rotationSpeed * delta * 5.0;
                }
            }
        }
    }

    /**
     * TRICKY: Wind direction vs windmill facing calculation.
     * 
     * Windmill faces direction base.rotation.y (yaw). The wind comes from velocity vector.
     * To determine if wind pushes blades clockwise or counter-clockwise:
     * 
     * We compute the dot product of the windmill's facing direction with the wind.
     * - cos(rotation.y) gives the Z component of facing direction
     * - sin(rotation.y) gives the X component of facing direction
     * 
     * Dot product = facing.z * wind.z + facing.x * wind.x
     * If negative, wind is coming from behind → spin opposite direction.
     */
    _calculateDirection(velocity, base) {
        const facingDotWind = Math.cos(base.rotation.y) * velocity.z + Math.sin(base.rotation.y) * velocity.x;
        return facingDotWind < 0 ? -1 : 1;
    }

    /**
     * TRICKY: Rotation speed from wind velocity components.
     * 
     * Speed is based on how much wind hits the blades face-on.
     * The formula projects wind velocity onto the windmill's facing direction,
     * plus the Y component (vertical wind) which always affects rotation.
     */
    _calculateRotationSpeed(velocity, base) {
        return Math.abs(velocity.y) +
            Math.abs(Math.cos(base.rotation.y)) * Math.abs(velocity.z) +
            Math.abs(Math.sin(base.rotation.y)) * Math.abs(velocity.x);
    }
}
