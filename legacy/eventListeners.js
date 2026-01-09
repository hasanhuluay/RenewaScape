import {boundingBoxes, camera, controls, getHeightAtTerrain, mouse, raycaster, terrain} from "./main.js";
import {
    showContextMenuBattery,
    showContextMenuHome,
    showContextMenuTerrain,
    showContextMenuWindmill,
    showContextMenuGeneral
} from "./contextMenus.js";

var isDragging = false;
var detailedMode = false;
export var objectBaseMoveTemp = null;
 let dragThreshold = 150;
 let dragStartTime = 0;


export function dragObject() {
    if(objectBaseMoveTemp!=null && isDragging && (Date.now() - dragStartTime) > dragThreshold )
    {
        raycaster.setFromCamera(mouse, camera);
        const intersects = raycaster.intersectObject(terrain);
        if (intersects.length > 0) {
            // Mouse is over a bounding box, so highlight it
            const intersectPoint = intersects[0].point;
            objectBaseMoveTemp.position.x=intersectPoint.x;
            objectBaseMoveTemp.position.z=intersectPoint.z;
            //set the y according to terrain
            if(!detailedMode){
                objectBaseMoveTemp.position.y = getHeightAtTerrain(intersectPoint.x,intersectPoint.z)+1;
            }
            // console.log(objectBaseMoveTemp.position.y);
        }
    }
}

export function detailedMove(event) {
    if(objectBaseMoveTemp!=null && isDragging)
    {
        if(!detailedMode && event.key==="+")
        {
            objectBaseMoveTemp.rotation.y += 0.1;
        }
        else if(!detailedMode && event.key==="-")
        {
            objectBaseMoveTemp.rotation.y -= 0.1;
        }
        else if(event.key==="k" || event.key==="K"){
            detailedMode = !detailedMode;
        }
        else if(detailedMode && event.key==="PageUp"){
            objectBaseMoveTemp.position.y+=1;
        }
        else if(detailedMode && event.key==="PageDown"){
            objectBaseMoveTemp.position.y-=1;
        }
        else if(detailedMode && event.key==="1"){
            objectBaseMoveTemp.scale.x+=0.1;
            objectBaseMoveTemp.scale.y+=0.1;
            objectBaseMoveTemp.scale.z+=0.1;
        }
        else if(detailedMode && event.key==="2"){
            objectBaseMoveTemp.scale.x-=0.1;
            objectBaseMoveTemp.scale.y-=0.1;
            objectBaseMoveTemp.scale.z-=0.1;
        }
        else if(detailedMode && event.key==="3")
            objectBaseMoveTemp.rotation.x += 0.1;
        else if(detailedMode && event.key==="4")
            objectBaseMoveTemp.rotation.x -= 0.1;
        else if(detailedMode && event.key==="5")
            objectBaseMoveTemp.rotation.y += 0.1;
        else if(detailedMode && event.key==="6")
            objectBaseMoveTemp.rotation.y -= 0.1;
        else if(detailedMode && event.key==="7")
            objectBaseMoveTemp.rotation.z += 0.1;
        else if(detailedMode && event.key==="8")
            objectBaseMoveTemp.rotation.z -= 0.1;

        

    }
}
export function moveObject(event) {
    if (event.button === 0) {
        dragStartTime = Date.now();
        isDragging = true;
        mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
        mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;

        raycaster.setFromCamera(mouse, camera);
        const intersects = raycaster.intersectObjects(boundingBoxes);
        if (intersects.length > 0) {

            // Mouse is over a bounding box, so highlight it
            const boundingBox = intersects[0].object;
            objectBaseMoveTemp = boundingBox.parent;
            console.log("pick");
            controls.enabled = false;
            intersects[0].object.visible = true;
            console.log(objectBaseMoveTemp.userData.type);
        } else {
            // Mouse is not over any bounding box, so make all invisible
            boundingBoxes.forEach(box => box.visible = false);
        }
    }
}

export function onMouseUp(event) {
    isDragging = false;
    controls.enabled = true;
    objectBaseMoveTemp = null;
}
export function onMouseMove(event) {
    mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
    mouse.y = - (event.clientY / window.innerHeight) * 2 + 1;
    raycaster.setFromCamera(mouse, camera);
    const intersects = raycaster.intersectObjects(boundingBoxes);
    if (intersects.length > 0) {
        // Mouse is over a bounding box, so highlight it
        intersects[0].object.visible = true;
    } else {
        // Mouse is not over any bounding box, so make all invisible
        boundingBoxes.forEach(box => box.visible = false);
    }

}






//right click menu
export var objectBaseTemp;
export function rightClick(event) {
    raycaster.setFromCamera(mouse, camera);
    const intersects = raycaster.intersectObjects(boundingBoxes);
    const intersectsTerrain = raycaster.intersectObject(terrain);
    if (intersects.length > 0) {
        controls.enabled = false;

        // Mouse is over a bounding box, remove the corresponding windmill
        const boundingBox = intersects[0].object;
        const objectBase = boundingBox.parent;
        objectBaseTemp = objectBase;
        //check object base is battery or windmill
        if(objectBase.userData.type === "battery"){
            showContextMenuBattery(event.clientX,event.clientY);
        }
        else if(objectBase.userData.type === "windmill"){
            //remove windmill
            showContextMenuWindmill(event.clientX,event.clientY);
        }
        else if(objectBase.userData.type === "home"){
            //remove windmill
            showContextMenuHome(event.clientX,event.clientY);
        }
        else if(objectBase.userData.type ==="stone" || objectBase.userData.type ==="tree"){
            //remove windmill
            showContextMenuGeneral(event.clientX,event.clientY);
        }

    }
    else if (intersectsTerrain.length > 0) {
        showContextMenuTerrain(event.clientX,event.clientY);
        //raycaster.setFromCamera(mouse, camera);



    }

}
