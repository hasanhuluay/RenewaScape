import * as THREE from 'three';
import * as mainF from './main.js'
import {openLightHomeCount, openAllLightHomeBecauseOfEnergy,closeAllLightHomeBecauseOfEnergy} from "./home.js";


export var batterys = [];
export const batteryCapacity = 100;
export var totalEnergy = 0;
const rotationSpeedWindmillFactory = 1.0;
const homeEnergyConsumption = .1;
var batterysCount = 0;
export function updateTotalEnergy(rotationSpeedWindmill){
    totalEnergy += rotationSpeedWindmill*rotationSpeedWindmillFactory;

}

export function updateBatteryLevels()
{

    totalEnergy -= homeEnergyConsumption*openLightHomeCount();


    if(totalEnergy<=0)
    {
        totalEnergy = 0;
        closeAllLightHomeBecauseOfEnergy();
    }
    else{
        openAllLightHomeBecauseOfEnergy();
    }

    if(totalEnergy> batterys.length*batteryCapacity)
        totalEnergy=batterys.length*batteryCapacity;
    var eachBatteryEnergy = totalEnergy/batterys.length;
    var fixColor = 0x949494;
    var currentColor = 0x000000;
    for(let i=0; i<batterys.length; i++){
        //if battery<25 color = red
        
        if(eachBatteryEnergy<=0){
            currentColor = 0x000000;
            batterys[i].batterySegments[0].material.color.set(fixColor);
            batterys[i].batterySegments[1].material.color.set(fixColor);
            batterys[i].batterySegments[2].material.color.set(fixColor);
            batterys[i].batterySegments[3].material.color.set(fixColor);
        }
        else if(eachBatteryEnergy<=25){
            currentColor = 0xff0000;
            batterys[i].batterySegments[0].material.color.set(currentColor);
            batterys[i].batterySegments[1].material.color.set(fixColor);
            batterys[i].batterySegments[2].material.color.set(fixColor);
            batterys[i].batterySegments[3].material.color.set(fixColor);
        }
        else if(eachBatteryEnergy<=50){
            currentColor = 0xff6600;
            batterys[i].batterySegments[0].material.color.set(currentColor);
            batterys[i].batterySegments[1].material.color.set(currentColor);
            batterys[i].batterySegments[2].material.color.set(fixColor);
            batterys[i].batterySegments[3].material.color.set(fixColor);
        }
        else if(eachBatteryEnergy<=85){
            currentColor = 0xffff00;
            batterys[i].batterySegments[0].material.color.set(currentColor);
            batterys[i].batterySegments[1].material.color.set(currentColor);
            batterys[i].batterySegments[2].material.color.set(currentColor);
            batterys[i].batterySegments[3].material.color.set(fixColor);
        }
        else{
            currentColor = 0x00ff00;
            batterys[i].batterySegments[0].material.color.set(currentColor);
            batterys[i].batterySegments[1].material.color.set(currentColor);
            batterys[i].batterySegments[2].material.color.set(currentColor);
            batterys[i].batterySegments[3].material.color.set(currentColor);
        }
    }



}

export function createBattery(batteryX=0,batteryY=290,batteryZ=120) {
    const segmentCount = 4;
    const segmentHeight = 5; // Pil toplam 5 birim yüksekliğinde
    const middleSegmentHeight = 2; // Orta segment 1 birim yüksekliğinde
    const battery= {
        base: null,
        edges: [],
        batterySegments: [],
        topOfBattery: null,
        index: batterysCount,
    }
    // var batteryX = 0;
    // var batteryY = 290;
    // var batteryZ = 120;
    var scaleFactor = 0.5;
    var base= new THREE.Mesh();
    base.position.set(batteryX,batteryY,batteryZ);
    mainF.scene.add(base);
    batteryX= 0;
    batteryY= 0;
    batteryZ= 0;

    // Adjust the size as needed
    for (var i = 0; i < segmentCount; i++) {
        var geometry = new THREE.CylinderGeometry(5, 5, segmentHeight, 32);
        var material = new THREE.MeshBasicMaterial({
            color: 0x949494,
        });
        var segment = new THREE.Mesh(geometry, material);
        segment.scale.set(scaleFactor, scaleFactor, scaleFactor);
        segment.position.z = batteryZ;
        segment.position.x = batteryX;
        segment.position.y = batteryY;
        base.add(segment);
        battery.batterySegments.push(segment);
        geometry = new THREE.CylinderGeometry(5, 5, middleSegmentHeight, 32);
        material = new THREE.MeshBasicMaterial({color: 0x000000});
        var batteryEdge = new THREE.Mesh(geometry, material);
        batteryEdge.scale.set(scaleFactor, scaleFactor, scaleFactor);
        batteryEdge.position.z = batteryZ;
        batteryEdge.position.x = batteryX;
        batteryY = batteryY + segmentHeight * scaleFactor;
        batteryEdge.position.y = batteryY - (((segmentHeight * scaleFactor) / 2) - ((middleSegmentHeight * scaleFactor) / 2));
        batteryY = batteryY + middleSegmentHeight * scaleFactor;
        base.add(batteryEdge);
        battery.edges.push(batteryEdge);

    }

    geometry = new THREE.CylinderGeometry(2, 2, 1, 32);
    material = new THREE.MeshBasicMaterial({
        color: 0x949494,

    });
    segment = new THREE.Mesh(geometry, material);
    segment.scale.set(scaleFactor, scaleFactor, scaleFactor);
    segment.position.z = batteryZ;
    segment.position.x = batteryX;
    segment.position.y = batteryY - (((segmentHeight * scaleFactor) / 2) - ((middleSegmentHeight * scaleFactor) / 2));
    base.add(segment);
    battery.topOfBattery = segment;

    const boundingBoxGeometry = new THREE.BoxGeometry(10*scaleFactor, segmentHeight*segmentCount*2*scaleFactor, 10*scaleFactor); // Adjust the size as needed
    const boundingBoxMaterial = new THREE.MeshBasicMaterial({ color: 0xff0000, wireframe: true, visible: true }); // Initially invisible
    const boundingBox = new THREE.Mesh(boundingBoxGeometry, boundingBoxMaterial);
    boundingBox.position.set(batteryX,batteryY-8,batteryZ);


    base.add(boundingBox);
    base.userData.boundingBox = boundingBox;
    base.userData.type = "battery";
    base.userData.index = batterysCount;
    mainF.boundingBoxes.push(boundingBox);
    battery.base = base;


    batterys.push(battery);
    return battery;
}

export function removeBattery(batteryBase) {
    totalEnergy-= totalEnergy/batterys.length;
    mainF.scene.remove(batteryBase);
    const boundingBoxIndex= mainF.boundingBoxes.indexOf(batteryBase.userData.boundingBox);
    mainF.boundingBoxes.splice(boundingBoxIndex,1);
    //find the index battery from batterys array
    for(let i=0; i<batterys.length; i++){
        if(batterys[i].base === batteryBase){

            batterys.splice(i,1);

            break;
        }
    }


}

