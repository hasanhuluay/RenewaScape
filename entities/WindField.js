import * as THREE from 'three';
import { Entity } from './Entity.js';

/**
 * WindField - GPU-optimized 3D wind simulation using InstancedMesh.
 * Cubes display velocity as RGB colors (R=X, G=Y, B=Z).
 * Toggle visibility with T key.
 */
export class WindField extends Entity {
    constructor(game) {
        super(game);
        this.cubeGroup = new THREE.Group();
        this.cubeGroup.visible = false;
        this.mesh.add(this.cubeGroup);

        // Grid config
        this.cubeSize = 20;
        this.numberOfLayers = 4;

        // Instanced rendering data
        this.instancedMesh = null;
        this.cubeData = [];
        this.cubeMap = {};

        // Physics parameters
        this.density = 0.2;
        this.viscosity = 0.2;
        this.maxTemperature = 150;

        this.lastUpdate = 0;
        this.updateInterval = 0.1;
    }

    async init() {
        this._generateCubes();
    }

    _generateCubes() {
        const terrain = this.game.world.terrain;
        if (!terrain || !terrain.mesh) return;

        const geometry = terrain.mesh.geometry;
        const params = geometry.parameters;
        const gridX = Math.floor(params.width / this.cubeSize);
        const gridZ = Math.floor(params.height / this.cubeSize);
        const totalCubes = gridX * gridZ * this.numberOfLayers;
        const offsetX = -params.width / 2;
        const offsetZ = -params.height / 2;

        /**
         * TRICKY: GPU Instancing with per-instance colors.
         * 
         * Instead of creating 30,000+ individual meshes (very slow), we use ONE InstancedMesh
         * that tells the GPU: "draw this box geometry 30,000 times at these positions/colors".
         * 
         * The key parts:
         * - instanceMatrix: Float32Array storing 4x4 transform matrix per instance (position/rotation/scale)
         * - instanceColor: We manually create this InstancedBufferAttribute to store RGB per cube
         * - DynamicDrawUsage: Tells GPU we'll update these buffers frequently (physics simulation)
         * 
         * Result: Single draw call renders all cubes. Goes from 5fps to 60fps.
         */
        const cubeGeom = new THREE.BoxGeometry(this.cubeSize, this.cubeSize, this.cubeSize);
        const cubeMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 1.0, depthWrite: true });
        this.instancedMesh = new THREE.InstancedMesh(cubeGeom, cubeMat, totalCubes);
        this.instancedMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        this.instancedMesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(totalCubes * 3), 3);
        this.instancedMesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
        this.cubeGroup.add(this.instancedMesh);

        /**
         * TRICKY: Reading terrain height directly from vertex buffer.
         * 
         * PlaneGeometry stores vertices in a flat Float32Array: [x0,y0,z0, x1,y1,z1, ...]
         * We need to find which vertex corresponds to world position (x, z).
         * 
         * Steps:
         * 1. Normalize x,z to 0-1 range across terrain width/height
         * 2. Convert to grid cell indices (col, row)
         * 3. Calculate vertex index: PlaneGeometry stores vertices row by row,
         *    with (widthSegments + 1) vertices per row
         * 4. Index into position array: vertex[idx].y is at position.array[idx * 3 + 1]
         * 
         * This avoids expensive raycasting to get terrain height.
         */
        const getHeight = (x, z) => {
            const nx = (x - offsetX) / params.width;
            const nz = (z - offsetZ) / params.height;
            const col = Math.max(0, Math.min(params.widthSegments, Math.floor(nx * params.widthSegments)));
            const row = Math.max(0, Math.min(params.heightSegments, Math.floor(nz * params.heightSegments)));
            const idx = row * (params.widthSegments + 1) + col;
            const pos = geometry.attributes.position.array;
            return (idx * 3 + 1 < pos.length) ? pos[idx * 3 + 1] : 0;
        };

        // Generate cube instances
        const dummy = new THREE.Object3D();
        let idx = 0;

        for (let i = 0; i < gridX; i++) {
            for (let j = 0; j < gridZ; j++) {
                const x = offsetX + i * this.cubeSize + this.cubeSize / 2;
                const z = offsetZ + j * this.cubeSize + this.cubeSize / 2;
                const bottomY = getHeight(x, z);

                for (let k = 0; k < this.numberOfLayers; k++) {
                    const y = bottomY + k * this.cubeSize + this.cubeSize / 2;
                    dummy.position.set(x, y, z);
                    dummy.updateMatrix();
                    this.instancedMesh.setMatrixAt(idx, dummy.matrix);

                    const velocity = new THREE.Vector3(Math.random() * 2 - 1, Math.random() * 2 - 1, Math.random() * 2 - 1);
                    this.cubeData.push({ i, j, k, position: new THREE.Vector3(x, y, z), velocity, pressure: 0, neighbors: [] });
                    this.cubeMap[`${i}-${j}-${k}`] = idx;
                    this.instancedMesh.setColorAt(idx, new THREE.Color(Math.abs(velocity.x), Math.abs(velocity.y), Math.abs(velocity.z)));
                    idx++;
                }
            }
        }

        this.instancedMesh.instanceMatrix.needsUpdate = true;
        this.instancedMesh.instanceColor.needsUpdate = true;
        this._buildNeighbors(gridX, gridZ);
        console.log(`WindField: Generated ${totalCubes} cubes`);
    }

    _buildNeighbors(dimX, dimZ) {
        this.cubeData.forEach((cube, idx) => {
            for (let di = -1; di <= 1; di++) {
                for (let dj = -1; dj <= 1; dj++) {
                    for (let dk = -1; dk <= 1; dk++) {
                        if (di === 0 && dj === 0 && dk === 0) continue;
                        const key = `${cube.i + di}-${cube.j + dj}-${cube.k + dk}`;
                        if (this.cubeMap[key] !== undefined) cube.neighbors.push(this.cubeMap[key]);
                    }
                }
            }
        });
    }

    toggleVisibility() {
        this.cubeGroup.visible = !this.cubeGroup.visible;
    }

    /** Find nearest wind cube to a world position */
    getClosestCube(position) {
        let closest = null, minDist = Infinity;
        for (const cube of this.cubeData) {
            const d = cube.position.distanceToSquared(position);
            if (d < minDist) { minDist = d; closest = cube; }
        }
        return closest;
    }

    update(delta) {
        this.lastUpdate += delta;
        if (this.lastUpdate > this.updateInterval) {
            this._updatePhysics(this.lastUpdate);
            this.lastUpdate = 0;
        }
    }

    _updatePhysics(dt) {
        const color = new THREE.Color();

        for (let i = 0; i < this.cubeData.length; i++) {
            const cube = this.cubeData[i];
            const avgVel = new THREE.Vector3();
            let count = 0;

            // Diffusion: average neighbor velocities
            for (const nIdx of cube.neighbors) {
                avgVel.add(this.cubeData[nIdx].velocity);
                count++;
            }

            if (count > 0) {
                avgVel.divideScalar(count);
                cube.velocity.lerp(avgVel, Math.min(1, this.viscosity * dt * 2));

                // Pressure gradient
                const gradient = new THREE.Vector3();
                for (const nIdx of cube.neighbors) {
                    const n = this.cubeData[nIdx];
                    const diff = cube.pressure - n.pressure;
                    gradient.addScaledVector(n.position.clone().sub(cube.position).normalize(), diff);
                }
                cube.velocity.add(gradient.multiplyScalar(this.density * dt * 5));
                cube.pressure += gradient.y * 0.1 * dt;
                cube.velocity.y -= 0.00001 * dt; // Gravity bias
            }

            // Update color based on velocity
            color.setRGB(Math.abs(cube.velocity.x), Math.abs(cube.velocity.y), Math.abs(cube.velocity.z));
            this.instancedMesh.setColorAt(i, color);
        }

        this.instancedMesh.instanceColor.needsUpdate = true;
    }

    /**
     * TRICKY: ES6 Proxy for legacy API compatibility.
     * 
     * Old code accessed: windField.cubeNeighbors["3-5-2"].cube.properties.velocity
     * New code uses: cubeData array with getClosestCube() method.
     * 
     * Rather than rewriting all legacy code, we use a Proxy to intercept property access.
     * When code reads cubeNeighbors["3-5-2"], the Proxy's get() handler:
     * 1. Receives key = "3-5-2"
     * 2. Looks up index in cubeMap
     * 3. Returns an object mimicking the old structure
     * 
     * This is a bridge pattern - allows gradual migration without breaking changes.
     */
    get cubeNeighbors() {
        const self = this;
        return new Proxy({}, {
            get(_, key) {
                const idx = self.cubeMap[key];
                if (idx !== undefined) {
                    const cube = self.cubeData[idx];
                    return { cube: { position: cube.position, properties: { velocity: cube.velocity } } };
                }
            }
        });
    }
}
