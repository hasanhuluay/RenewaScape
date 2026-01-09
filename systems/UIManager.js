import * as THREE from 'three';

export class UIManager {
    constructor(game) {
        this.game = game;
        this.applyBtn = document.getElementById('applyButton');
        this.cancelBtn = document.getElementById('cancelButton');
        this.infoBox = document.getElementById('infoBox');

        this._bindEvents();
        this.hidePlacementUI();
    }

    _bindEvents() {
        if (this.applyBtn) {
            this.applyBtn.addEventListener('click', () => {
                this.game.confirmPlacement();
            });
        }
        if (this.cancelBtn) {
            this.cancelBtn.addEventListener('click', () => {
                this.game.cancelPlacement();
            });
        }
    }

    showPlacementUI(windmill) {
        if (this.applyBtn) this.applyBtn.style.display = 'block';
        if (this.cancelBtn) this.cancelBtn.style.display = 'block';
        if (this.infoBox) {
            this.infoBox.style.display = 'block';

            // Calculate wind speed from WindField at windmill position
            let windSpeed = 0;
            const windField = this.game.world.windField;
            if (windField && windField.getClosestCube) {
                const worldPos = new THREE.Vector3();
                windmill.base.getWorldPosition(worldPos);
                const closestCube = windField.getClosestCube(worldPos);
                if (closestCube) {
                    // Wind speed = magnitude of velocity vector
                    const v = closestCube.velocity;
                    windSpeed = Math.sqrt(v.x * v.x + v.y * v.y + v.z * v.z);
                }
            }

            this.infoBox.innerHTML = `
                <strong>Windmill Placement</strong><br>
                Wind Speed: ${windSpeed.toFixed(2)}<br>
                <br>
                Use <strong>Arrow Keys</strong> to Rotate.<br>
                Click <strong>Apply</strong> to build.
            `;
        }

        // Store reference to update info during placement
        this._activeWindmill = windmill;
        this._updatePlacementInfo();
    }

    _updatePlacementInfo() {
        if (!this._activeWindmill || !this.infoBox) return;

        const windmill = this._activeWindmill;
        const windField = this.game.world.windField;

        if (windField && windField.getClosestCube && windmill.base) {
            const worldPos = new THREE.Vector3();
            windmill.base.getWorldPosition(worldPos);
            const closestCube = windField.getClosestCube(worldPos);

            if (closestCube) {
                const v = closestCube.velocity;
                const windSpeed = Math.sqrt(v.x * v.x + v.y * v.y + v.z * v.z);

                this.infoBox.innerHTML = `
                    <strong>Windmill Placement</strong><br>
                    Wind Speed: ${windSpeed.toFixed(2)}<br>
                    <br>
                    Use <strong>Arrow Keys</strong> to Rotate.<br>
                    Click <strong>Apply</strong> to build.
                `;
            }
        }

        // Update every frame while placing
        if (this._activeWindmill) {
            requestAnimationFrame(() => this._updatePlacementInfo());
        }
    }

    hidePlacementUI() {
        this._activeWindmill = null; // Stop the update loop
        if (this.applyBtn) this.applyBtn.style.display = 'none';
        if (this.cancelBtn) this.cancelBtn.style.display = 'none';
        if (this.infoBox) this.infoBox.style.display = 'none';
    }

    createContextMenu() {
        this.contextMenu = document.createElement('div');
        this.contextMenu.id = 'contextMenu';
        this.contextMenu.style.position = 'absolute';
        this.contextMenu.style.background = '#f0f0f0';
        this.contextMenu.style.border = '1px solid #d0d0d0';
        this.contextMenu.style.padding = '0.5em 1em';
        this.contextMenu.style.display = 'none';
        this.contextMenu.style.zIndex = '1000';
        this.contextMenu.style.boxShadow = '0 2px 5px rgba(0,0,0,0.2)';
        this.contextMenu.style.borderRadius = '4px';

        document.body.appendChild(this.contextMenu);

        // Global click to close
        window.addEventListener('click', (e) => {
            if (this.contextMenu.style.display === 'block') {
                this.hideContextMenu();
            }
        });

        // Prevent context menu on the context menu itself
        this.contextMenu.addEventListener('contextmenu', (e) => e.preventDefault());
    }

    showContextMenu(x, y, items) {
        if (!this.contextMenu) this.createContextMenu();

        // Disable controls
        if (this.game.controls) this.game.controls.enabled = false;

        this.contextMenu.innerHTML = '';
        this.contextMenu.style.left = `${x}px`;
        this.contextMenu.style.top = `${y}px`;
        this.contextMenu.style.display = 'block';

        items.forEach(item => {
            const div = document.createElement('div');
            div.textContent = item.label;
            div.style.padding = '5px 10px';
            div.style.cursor = 'pointer';
            div.style.userSelect = 'none';
            div.style.transition = 'background 0.2s';

            div.addEventListener('mouseenter', () => div.style.background = '#e0e0e0');
            div.addEventListener('mouseleave', () => div.style.background = 'transparent');

            div.addEventListener('click', (e) => {
                e.stopPropagation(); // Stop propagation?
                // If we stop propagation, global click listener might not fire to hide?
                // But we manually call hideContextMenu() here.
                this.hideContextMenu();
                if (item.action) item.action();
            });

            this.contextMenu.appendChild(div);
        });
    }

    hideContextMenu() {
        if (this.contextMenu) {
            this.contextMenu.style.display = 'none';
            // Re-enable controls
            // if (this.game.controls) this.game.controls.enabled = true;
            if (this.game.resetControls) this.game.resetControls();
        }
    }
}
