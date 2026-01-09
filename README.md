# Wind Energy Simulator

A 3D interactive wind energy simulation built with Three.js. Place windmills, homes, and batteries on a procedural terrain, and watch windmills spin based on a real-time wind physics simulation.

![Wind Field Visualization](https://via.placeholder.com/600x300?text=Wind+Field+RGB+Cubes)

## Features

- **3D Terrain** - Procedurally generated landscape with grass, dirt, and snow textures
- **Wind Field Simulation** - GPU-accelerated 3D wind physics with neighbor diffusion
- **Windmills** - Blades rotate based on local wind velocity and direction
- **Interactive Placement** - Right-click context menu for adding/removing entities
- **Glazing Effect** - Animated shader on windmills during placement
- **First-Person Camera** - WASD movement with mouse look

## Controls

| Action | Control |
|--------|---------|
| Move | W, A, S, D |
| Look Around | Mouse |
| Toggle Wind Field | T |
| Context Menu | Right-Click |
| Rotate Windmill | Arrow Keys (during placement) |

## Architecture

```
core/
├── Game.js           # Main game loop, scene, camera, controls
├── InputManager.js   # Keyboard/mouse input handling
├── ResourceManager.js # Model/texture loading and caching
└── Shaders.js        # GLSL shaders for terrain, windmills, etc.

entities/
├── Entity.js         # Base class for all game entities
├── Windmill.js       # Wind turbine with animated blades
├── WindField.js      # 3D wind simulation grid (GPU instanced)
├── HomeV2.js         # House entity with lights
└── BatteryV2.js      # Battery storage entity

systems/
├── EconomySystem.js     # Entity management and economy logic
├── InteractionSystemV3.js # Raycasting, placement, context menus
└── UIManager.js         # HTML overlay UI

world/
├── World.js          # Terrain, skybox, environment setup
└── Terrain.js        # Procedural terrain generation
```

## Tricky Implementation Details

### 1. GPU Instanced Wind Field (`WindField.js`)

**Problem**: Rendering 30,000+ individual cube meshes = 5 FPS.

**Solution**: Use `THREE.InstancedMesh` to batch all cubes into a single draw call.

```javascript
// One mesh, 30k instances
this.instancedMesh = new THREE.InstancedMesh(geometry, material, 30000);

// Per-instance color stored in custom buffer attribute
this.instancedMesh.instanceColor = new THREE.InstancedBufferAttribute(
    new Float32Array(30000 * 3), 3
);
```

Each cube's color represents wind velocity: **Red = X**, **Green = Y**, **Blue = Z**.

---

### 2. Blade Rotation Pivot Fix (`Windmill.js`)

**Problem**: OBJ model has blades at world coordinates. Rotating `blade.rotation.x` makes blades orbit the origin instead of spinning around the hub.

**Solution**: Shift all blade vertices so their geometric center is at (0,0,0), then position the blade group at the original offset.

```javascript
// Calculate blade center
const avgY = sumOfAllBladeVerticesY / vertexCount;
const avgZ = sumOfAllBladeVerticesZ / vertexCount;

// Move vertices to center
for (let i = 0; i < vertices.length; i += 3) {
    vertices[i + 1] -= avgY;  // Shift Y
    vertices[i + 2] -= avgZ;  // Shift Z
}

// Restore visual position via group transform
blade.position.y = avgY;
blade.position.z = avgZ;
```

Now `blade.rotation.x` spins the blades around their hub.

---

### 3. Deep Cloning Models (`Windmill.js`)

**Problem**: ResourceManager caches loaded OBJ models. All windmills share the same geometry/material references.

**Solution**: Deep clone geometry AND materials for each instance.

```javascript
const model = originalModel.clone();
model.traverse(child => {
    if (child.geometry) child.geometry = child.geometry.clone();
    if (child.material) child.material = child.material.clone();
});
```

Without this, modifying one windmill's vertices affects ALL windmills.

---

### 4. Terrain Height from Vertex Buffer (`WindField.js`)

**Problem**: Need terrain height at arbitrary (x, z) position without expensive raycasting.

**Solution**: Read directly from PlaneGeometry's vertex buffer.

```javascript
// Convert world position to grid indices
const col = Math.floor(normalizedX * widthSegments);
const row = Math.floor(normalizedZ * heightSegments);

// Index into flat vertex array (row-major order)
const vertexIndex = row * (widthSegments + 1) + col;
const height = positionArray[vertexIndex * 3 + 1];  // Y component
```

---

### 5. Legacy API Bridge with Proxy (`WindField.js`)

**Problem**: Old code accessed `windField.cubeNeighbors["3-5-2"].cube.properties.velocity`. New code uses `cubeData` array.

**Solution**: ES6 Proxy intercepts property access and transforms it.

```javascript
get cubeNeighbors() {
    return new Proxy({}, {
        get(_, key) {
            const idx = self.cubeMap[key];  // "3-5-2" -> array index
            const cube = self.cubeData[idx];
            return { cube: { position: cube.position, properties: { velocity: cube.velocity } } };
        }
    });
}
```

Allows gradual migration without breaking legacy code.

---

### 6. Camera Control Reset (`Game.js`)

**Problem**: FirstPersonControls tracks mouse position internally. When controls are disabled during context menu, mouse delta accumulates, causing camera jump when re-enabled.

**Solution**: Fully dispose and recreate controls after each interaction.

```javascript
resetControls() {
    this.controls.dispose();  // Remove event listeners
    this.controls = new FirstPersonControls(...);  // Fresh instance
    this.clock.getDelta();  // Clear accumulated time
}
```

---

## Running Locally

```bash
# Install dependencies (if using npm)
npm install

# Start development server
npm run dev

# Or use any static server:
npx serve .
```

Open `http://localhost:3000` in your browser.

## Dependencies

- [Three.js](https://threejs.org/) - 3D rendering
- ES6 Modules - Native browser support

## License

MIT
