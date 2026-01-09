import * as THREE from 'three';

export class InputManager {
    constructor() {
        this.keys = {};
        this.mouse = new THREE.Vector2();
        this.mouseDown = false;
        this.rightDown = false;

        // Bind methods
        this._onKeyDown = this._onKeyDown.bind(this);
        this._onKeyUp = this._onKeyUp.bind(this);
        this._onMouseMove = this._onMouseMove.bind(this);
        this._onMouseDown = this._onMouseDown.bind(this);
        this._onMouseUp = this._onMouseUp.bind(this);

        this._initListeners();
    }

    _initListeners() {
        window.addEventListener('keydown', this._onKeyDown);
        window.addEventListener('keyup', this._onKeyUp);
        window.addEventListener('mousemove', this._onMouseMove);
        window.addEventListener('mousedown', this._onMouseDown);
        window.addEventListener('mouseup', this._onMouseUp);
        // context menu often interferes with games
        window.addEventListener('contextmenu', (e) => e.preventDefault());
    }

    _onKeyDown(event) {
        this.keys[event.key] = true;
    }

    _onKeyUp(event) {
        this.keys[event.key] = false;
    }

    _onMouseMove(event) {
        // Normalize mouse coordinates to -1 to +1
        this.mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
        this.mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;
    }

    _onMouseDown(event) {
        if (event.button === 0) { // Left
            this.mouseDown = true;
            if (this.onMouseDown) this.onMouseDown(event);
        } else if (event.button === 2) { // Right
            this.rightDown = true;
            if (this.onRightClick) this.onRightClick(event);
        }
    }

    _onMouseUp(event) {
        if (event.button === 0) {
            this.mouseDown = false;
        } else if (event.button === 2) {
            this.rightDown = false;
        }
    }

    isKeyDown(key) {
        return !!this.keys[key];
    }

    getMouseNDC() {
        return this.mouse;
    }

    isMouseDown() {
        return this.mouseDown;
    }

    isRightDown() {
        return this.rightDown;
    }

    // Callbacks setters
    setRightClickHandler(callback) {
        this.onRightClick = callback;
    }
}
