import { OBJLoader } from 'three/addons/loaders/OBJLoader.js';
import { TextureLoader } from "three";
import * as THREE from 'three';
import { scene, boundingBoxes } from "./main.js";

var homes = [];

var homeCounter = 0;
var onLightTexture;
var offLightTexture;
var homeObj = null;
export async function loadHomeObj() {
    var scale = 1;
    var base = new THREE.Mesh();
    const homeTextureLoader = new TextureLoader();
    const objLoaderHome = new OBJLoader();
    const [onLight, hObj, offLight] = await Promise.all([
        homeTextureLoader.loadAsync('./models/home/onLightTexture.jpg'),
        objLoaderHome.loadAsync('./models/home/farmhouse_obj.obj'),
        homeTextureLoader.loadAsync('./models/home/FarmhouseTexture.jpg')
    ]);
    onLightTexture = onLight;
    offLightTexture = offLight;
    hObj.traverse(function (child) {   // aka setTexture
        if (child.isMesh) {
            child.material.map = onLight;
            child.geometry.computeVertexNormals();
        }
    });
    base.add(hObj);
    // scene.add(base);
    base.scale.set(scale, scale, scale);
    base.position.set(100, 200, -50);
    base.userData.type = "home";
    base.userData.index = homeCounter;

    //  homeCounter++;
    const boundingBoxGeometry = new THREE.BoxGeometry(25 * scale, 25 * scale, 50 * scale); // Adjust the size as needed
    const boundingBoxMaterial = new THREE.MeshBasicMaterial({ color: 0xff0000, wireframe: true, visible: true }); // Initially invisible
    const boundingBox = new THREE.Mesh(boundingBoxGeometry, boundingBoxMaterial);
    boundingBox.position.set(0, 10, 5);
    base.add(boundingBox);
    base.userData.boundingBox = boundingBox;
    homeObj = base;
    boundingBoxes.push(boundingBox);


}
export function createHome(intersectPoint) {

    if (homeObj == null) {
        loadHomeObj();
    }
    //copy homeObj
    var base = homeObj.clone();
    intersectPoint.y = intersectPoint.y + 5;
    base.position.copy(intersectPoint);
    scene.add(base);
    base.userData.type = "home";
    base.userData.index = homeCounter;
    //add light on off variable
    base.userData.lightOn = true;
    homeCounter++;
    const boundingBoxGeometry = new THREE.BoxGeometry(25, 25, 50); // Adjust the size as needed
    const boundingBoxMaterial = new THREE.MeshBasicMaterial({ color: 0xff0000, wireframe: true, visible: true }); // Initially invisible
    const boundingBox = new THREE.Mesh(boundingBoxGeometry, boundingBoxMaterial);
    boundingBox.position.set(0, 10, 5);
    base.add(boundingBox);
    base.userData.boundingBox = boundingBox;
    boundingBoxes.push(boundingBox);
    //create cylinder
    var geometry = new THREE.CylinderGeometry(2, 2, 10, 32);
    var material = new THREE.MeshBasicMaterial({ color: 0x000000 });
    var cylinder = new THREE.Mesh(geometry, material);
    var x = 5;
    var z = 5;
    cylinder.position.set(-5, -5, 22);
    base.add(cylinder);
    //copy cylinder
    var cylinder2 = cylinder.clone();
    cylinder2.position.set(5, -5, 22);
    base.add(cylinder2);
    //copy cylinder
    var cylinder3 = cylinder.clone();
    cylinder3.position.set(5, -5, -18);
    base.add(cylinder3);
    //copy cylinder
    var cylinder4 = cylinder.clone();
    cylinder4.position.set(-5, -5, -18);
    base.add(cylinder4);


    homes.push(base);


}

export function removeHome(base) {
    scene.remove(base);
    const boundingBoxIndex = boundingBoxes.indexOf(base.userData.boundingBox);
    boundingBoxes.splice(boundingBoxIndex, 1);
    for (let i = 0; i < homes.length; i++) {
        if (homes[i].base === base) {
            homes.splice(i, 1);
        }
    }
}

export function openLight(base) {
    if (base.userData.lightOn)
        return;

    //change texture
    base.traverse(function (child) {
        if (child.isMesh) {
            child.material.map = onLightTexture;
        }
    });
    base.userData.lightOn = true;


}

export function closeLight(base) {
    if (!base.userData.lightOn)
        return;

    //change texture
    base.traverse(function (child) {
        if (child.isMesh) {
            child.material.map = offLightTexture;
        }
    });
    base.userData.lightOn = false;

}
export function openLightHomeCount() {
    var count = 0;
    for (let i = 0; i < homes.length; i++) {
        if (homes[i].userData.lightOn) {
            count++;
        }
    }
    return count;
}
export function closeAllLightHomeBecauseOfEnergy() {
    for (let i = 0; i < homes.length; i++) {
        if (homes[i].userData.lightOn) {
            homes[i].traverse(function (child) {
                if (child.isMesh) {
                    child.material.map = offLightTexture;
                }
            });
        }
    }
}
export function openAllLightHomeBecauseOfEnergy() {
    for (let i = 0; i < homes.length; i++) {
        if (homes[i].userData.lightOn) {
            homes[i].traverse(function (child) {
                if (child.isMesh) {
                    child.material.map = onLightTexture;
                }
            });
        }

    }
}