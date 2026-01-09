import {
    applyButton,
    boundingBoxes,
    camera,
    cancelButton,
    controls,
    infoBox,
    mouse,
    raycaster, scene,
    terrain,
    spotLight,
    spotLight2,
    baseMaterial,
    bladeMaterial,
    windmillStarterMaterial,
    cubeNeighbors,
    windmillToonMaterial,
    isToon
} from "./main.js";
import * as THREE from 'three';
import { OBJLoader } from 'three/addons/loaders/OBJLoader.js';
export let windmills = [];
export let tempWindmill = null;
export let isPlacingWindmill = false;
var windMillCounter = 0;
var loaderModel = new OBJLoader();
var windTurbineObj;
var windTurbineBlades;
var averageWindTurbineBladeY;
var averageWindTurbineBladeZ;


//Wind Mill Creation and object placement logic.
///////////////////////////////////
export function loadModel() {

    loaderModel.load('./models/wind_turbine.obj', function (model) {


        const baseMaterial = new THREE.ShaderMaterial({

            vertexShader: baseVertexShader,
            fragmentShader: baseFragmentShader
        });

        model.scale.set(5, 5, 5);
        var totalPosY = 0;
        var totalY = 0;
        var totalPosZ = 0;
        var totalZ = 0;
        for (let i = 0; i < model.children[2].geometry.attributes.position.array.length; i += 3) {
            totalPosY += model.children[2].geometry.attributes.position.array[i + 1];
            totalY++;
            totalPosZ += model.children[2].geometry.attributes.position.array[i + 2];
            totalZ++;
        }
        for (let i = 0; i < model.children[3].geometry.attributes.position.array.length; i += 3) {
            totalPosY += model.children[3].geometry.attributes.position.array[i + 1];
            totalY++;
            totalPosZ += model.children[3].geometry.attributes.position.array[i + 2];
            totalZ++;
        }
        for (let i = 0; i < model.children[4].geometry.attributes.position.array.length; i += 3) {
            totalPosY += model.children[4].geometry.attributes.position.array[i + 1];
            totalY++;
            totalPosZ += model.children[4].geometry.attributes.position.array[i + 2];
            totalZ++;
        }
        averageWindTurbineBladeZ = totalPosZ / totalZ;
        averageWindTurbineBladeY = totalPosY / totalY;
        for (let i = 0; i < model.children[2].geometry.attributes.position.array.length; i += 3) {
            model.children[2].geometry.attributes.position.array[i + 1] -= averageWindTurbineBladeY;
            model.children[2].geometry.attributes.position.array[i + 2] -= averageWindTurbineBladeZ;

        }
        for (let i = 0; i < model.children[3].geometry.attributes.position.array.length; i += 3) {
            model.children[3].geometry.attributes.position.array[i + 1] -= averageWindTurbineBladeY;
            model.children[3].geometry.attributes.position.array[i + 2] -= averageWindTurbineBladeZ;
        }
        for (let i = 0; i < model.children[4].geometry.attributes.position.array.length; i += 3) {
            model.children[4].geometry.attributes.position.array[i + 1] -= averageWindTurbineBladeY;
            model.children[4].geometry.attributes.position.array[i + 2] -= averageWindTurbineBladeZ;
        }
        windTurbineObj = model.clone();
        windTurbineBlades = model.clone();
        for (let i = windTurbineBlades.children.length - 1; i >= 0; i--) {
            if (i != 4 && i != 3 && i != 2) {
                windTurbineBlades.remove(windTurbineBlades.children[i]);
            }
        }
        windTurbineObj.remove(windTurbineObj.children[4]);
        windTurbineObj.remove(windTurbineObj.children[3]);
        windTurbineObj.remove(windTurbineObj.children[2]);
        // Set up any initial properties of the model if needed
    });
}

export function createWindmill(intersectPoint, isTemp = false) {
    // Windmill Base Geometry
    const base = windTurbineObj.clone();
    base.traverse((mesh) => {
        // You can also check for id / name / type here.
        mesh.material = windmillStarterMaterial;
    });
    base.position.copy(intersectPoint);
    scene.add(base);
    const blade = windTurbineBlades.clone();
    blade.traverse((mesh) => {
        // You can also check for id / name / type here.
        mesh.material = windmillStarterMaterial;
    });
    blade.scale.set(1, 1, 1);
    blade.position.y = averageWindTurbineBladeY;
    blade.position.z = averageWindTurbineBladeZ;
    base.add(blade);
    base.rotation.y = Math.PI / 2;
    // Create a bounding box
    const boundingBoxGeometry = new THREE.BoxGeometry(5, 18, 5); // Adjust the size as needed
    const boundingBoxMaterial = new THREE.MeshBasicMaterial({ color: 0xff0000, wireframe: true, visible: true }); // Initially invisible
    const boundingBox = new THREE.Mesh(boundingBoxGeometry, boundingBoxMaterial);

    // Add bounding box to the windmill
    base.add(boundingBox);
    base.userData.boundingBox = boundingBox;
    base.userData.type = "windmill";
    base.userData.index = windMillCounter;

    // Add the bounding box to the array
    boundingBoxes.push(boundingBox);
    var closestCube = null;
    var closestDistance = 100000;
    //take from cubeNeighbors
    for (const [index, data] of Object.entries(cubeNeighbors)) {
        const cube = data.cube;
        const distance = cube.position.distanceTo(base.position);
        if (distance < closestDistance) {
            closestDistance = distance;
            closestCube = cube;
        }
    }
    // calculate torque
    var velo = closestCube.properties.velocity;
    const windmill = {
        velo,
        closestCube,
        base,
        blade,
        rotationSpeed: calculateDirection(velo, base) * calculateRotationSpeed(velo, base), // give initial rotational speed
        isTemp,
        index: windMillCounter // Store the index of the windmill to be able to delete
    };

    // Don't push temp windmills into the array push after second mouse click.
    if (!isTemp) {
        windmills.push(windmill);
    }

    return windmill;

}



export function calculateDirection(velocity, base) {
    if (Math.cos(base.rotation.y) * velocity.z + Math.sin(base.rotation.y) * velocity.x < 0) {
        return -1;
    }
    else {
        return 1;
    }
}

export function calculateRotationSpeed(velocity, base) {
    return Math.abs(velocity.y) + Math.abs(Math.cos(base.rotation.y)) * Math.abs(velocity.z) + Math.abs(Math.sin(base.rotation.y)) * Math.abs(velocity.x);
}




function lastPlacement() {
    isPlacingWindmill = false;
}

export function finalizeWindmillPlacement() {
    if (tempWindmill) {
        tempWindmill.base.material.opacity = 1.0;
        tempWindmill.base.material.transparent = false;
        tempWindmill.blade.material.opacity = 1.0;
        tempWindmill.blade.material.transparent = false;
        tempWindmill.base.traverse((mesh) => {
            //if it is not boundingbox
            if (mesh != tempWindmill.base.userData.boundingBox) {
                if (isToon) {
                    mesh.material = windmillToonMaterial;
                }
                else {
                    mesh.material = baseMaterial;
                }
            }
        });
        tempWindmill.blade.traverse((mesh) => {
            if (isToon) {
                mesh.material = windmillToonMaterial;
            }
            else {
                mesh.material = baseMaterial;
            }

        });
        windmills.push(tempWindmill);

        tempWindmill = null; // Reset the temp windmill
        controls.enabled = true;  // Re-enable camera movement

        // Hide the buttons
        applyButton.style.display = 'none';
        cancelButton.style.display = 'none';
        infoBox.style.display = 'none';
        setTimeout(lastPlacement, 200);

    }
}

export function placeObject() {
    raycaster.setFromCamera(mouse, camera);

    // Check for intersection with bounding boxes first
    let intersectsBoundingBox = raycaster.intersectObjects(boundingBoxes);
    if (intersectsBoundingBox.length > 0) {
        // Clicked on a bounding box, do nothing
        return;
    }

    // Check for intersection with the terrain
    let intersectsTerrain = raycaster.intersectObject(terrain);
    if (intersectsTerrain.length > 0) {
        const intersectPoint = intersectsTerrain[0].point;

        if (!isPlacingWindmill) {
            // First click, create a temporary windmill, disable camera movement, and teleport camera
            tempWindmill = createWindmill(intersectPoint, true);
            scene.add(tempWindmill.base);
            isPlacingWindmill = true;
            controls.enabled = false;  // Disable camera movement

            applyButton.style.display = 'block';
            cancelButton.style.display = 'block';
            infoBox.style.display = 'block';

            const currentWindmillCount = windmills.length;
            infoBox.innerHTML = `Windmill Information:
                                <br>
                                <br>Rotation Speed of the Current Windmill: ${Math.abs(tempWindmill.rotationSpeed)}
                                <br>
                                <br>Total Windmill Count: ${currentWindmillCount}
                                <br>
                                <br>Do you want to add this windmill?`;
            //teleportCameraToWindmill(intersectPoint);  // Teleport camera to windmill
        }
    }
}
export function moveTempWindmill(event) {
    if (isPlacingWindmill && tempWindmill) {
        switch (event.key) {
            case 'ArrowLeft': // Rotate left
                tempWindmill.base.rotation.y -= Math.PI / 4;
                break;
            case 'ArrowRight': // Rotate right
                tempWindmill.base.rotation.y += Math.PI / 4;
                break;
            // Add cases for ArrowUp and ArrowDown if needed
        }
    }
}

export function removeWindmillFromScene(windmillBase) {
    // Remove the windmill base and its children (blades, bounding box) from the scene
    scene.remove(windmillBase);

    // Also remove the bounding box from the boundingBoxes array
    const boundingBoxIndex = boundingBoxes.indexOf(windmillBase.userData.boundingBox);
    if (boundingBoxIndex > -1) {
        boundingBoxes.splice(boundingBoxIndex, 1);
    }


    // Remove the windmill from the windmills array
    for (let i = 0; i < windmills.length; i++) {
        if (windmills[i].base === windmillBase) {
            windmills.splice(i, 1);
            break;
        }
    }

}

export function cancelWindmillPlacement() {
    if (tempWindmill) {
        // Remove the temporary windmill and re-enable camera movement
        scene.remove(tempWindmill.base);
        boundingBoxes.pop();
        tempWindmill = null;
        controls.enabled = true;

        // Hide the buttons
        applyButton.style.display = 'none';
        cancelButton.style.display = 'none';
        infoBox.style.display = 'none';
        setTimeout(lastPlacement, 200);
    }
}