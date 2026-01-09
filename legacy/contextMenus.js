import {boundingBoxes, controls, raycaster,  terrain,removeStone,removeTree} from "./main.js";
import * as battery from "./battery.js";
import {objectBaseTemp} from "./eventListeners.js";
import {placeObject,removeWindmillFromScene} from "./windmill.js";
import {createHome, removeHome,openLight,closeLight} from "./home.js";

//write the context menu style
// var style = document.createElement('style');
// style.innerHTML = `
// #contextMenu {
//     position: absolute;
//     background: #f0f0f0;
//     border: 1px solid #d0d0d0;
//     padding: 0.5em 1em;
//     display: none;
//     z-index: 100;
// }
// #contextMenu div {
//     padding: 0.5em 0.5em;
//     cursor: pointer;
//     user-select: none;
// }
// #contextMenu div:hover {
//     background: #e0e0e0;
// }
// `;
// document.head.appendChild(style);

//create context menu for light
export var contextMenuLight = document.createElement('div');
contextMenuLight.id = 'contextMenu';
document.body.appendChild(contextMenuLight);
var contextMenuLightMenuItems = [ `Delete`,`Cancel` ];




//right click Terrain

export var contextMenuTerrain = document.createElement('div');
contextMenuTerrain.id = 'contextMenu';


document.body.appendChild(contextMenuTerrain);
var menuItems = ['Add Home', 'Add Battery', 'Add Windmill', `Cancel`];
menuItems.forEach(function (item) {
    var menuItem = document.createElement('div');
    menuItem.textContent = item;

    // Menü öğesine tıklanma olayını ekle
    menuItem.addEventListener('click', function (event) {
        event.stopPropagation();
        controls.enabled = true;
        console.log('Tıklanan: ' + item);

        const intersectPoint = raycaster.intersectObject(terrain)[0].point;

        if (item === 'Add Home') {
            createHome(intersectPoint);

        }
        else if (item === 'Add Battery') {
            battery.createBattery(intersectPoint.x,intersectPoint.y,intersectPoint.z);
            console.log("battery created")
        }
        else if (item === 'Add Windmill') {
            placeObject();
        }
        else if (item === 'Cancel') {

        }

        // Sağ tıklama menüsünü gizle
        contextMenuTerrain.style.display = 'none';

    });

    // Menü öğesini sağ tıklama menüsüne ekle
    contextMenuTerrain.appendChild(menuItem);
});

export function  showContextMenuTerrain(X, Y){
    contextMenuTerrain.style.left =  X + 'px';
    contextMenuTerrain.style.top =  Y + 'px';
    contextMenuTerrain.style.display = 'block';
    controls.enabled = false;
    //close context menu when click outside
    window.addEventListener('click', function(e){
        if (document.getElementById('contextMenu').contains(e.target)){
            // Clicked in box
        } else{
            // Clicked outside the box
            contextMenuTerrain.style.display = 'none';
            controls.enabled = true;
            window.removeEventListener('click', function(e){});

        }
    });
    //close other context menus
    contextMenuBattery.style.display = 'none';
    contextMenuWindmill.style.display = 'none';
    contextMenuHome.style.display = 'none';
    contextMenuGeneral.style.display = 'none';
}

//right click battery
export var contextMenuBattery = document.createElement('div');
contextMenuBattery.id = 'contextMenu';
document.body.appendChild(contextMenuBattery);
var contextMenuBatteryMenuItems = [ `Delete`,`Cancel` ];
contextMenuBatteryMenuItems.forEach(function (item) {
    var menuItem = document.createElement('div');
    menuItem.textContent = item;

    // Menü öğesine tıklanma olayını ekle
    menuItem.addEventListener('click', function (event) {
        event.stopPropagation();

        // Tıklanan seçeneğe özel fonksiyonu burada çağırabilirsiniz
        controls.enabled = true;
        console.log('Tıklanan: ' + item);



        if (item === 'Delete') {

            battery.removeBattery(objectBaseTemp);
            console.log("delete battery")
        }
        else if (item === 'Cancel') {

        }

        // Sağ tıklama menüsünü gizle
        contextMenuBattery.style.display = 'none';

    });

    // Menü öğesini sağ tıklama menüsüne ekle
    contextMenuBattery.appendChild(menuItem);
}
);
export function  showContextMenuBattery(X, Y){
    contextMenuBattery.style.left =  X + 'px';
    contextMenuBattery.style.top =  Y + 'px';
    contextMenuBattery.style.display = 'block';
    controls.enabled = false;
    //close context menu when click outside
    window.addEventListener('click', function(e){
        if (document.getElementById('contextMenu').contains(e.target)){
            // Clicked in box
        } else{
            // Clicked outside the box
            contextMenuBattery.style.display = 'none';
            controls.enabled = true;
            window.removeEventListener('click', function(e){});

        }
    });
    //close other context menus
    contextMenuTerrain.style.display = 'none';
    contextMenuWindmill.style.display = 'none';
    contextMenuHome.style.display = 'none';
    contextMenuGeneral.style.display = 'none';
}

//right click windmill
export var contextMenuWindmill = document.createElement('div');
contextMenuWindmill.id = 'contextMenu';
document.body.appendChild(contextMenuWindmill);
var contextMenuWindmillMenuItems = [ `Delete`,`Cancel` ];

contextMenuWindmillMenuItems.forEach(function (item) {
    var menuItem = document.createElement('div');
    menuItem.textContent = item;

    // Menü öğesine tıklanma olayını ekle
    menuItem.addEventListener('click', function () {
        controls.enabled = true;
        console.log('Tıklanan: ' + item);

        if (item === 'Delete') {
            removeWindmillFromScene(objectBaseTemp);
            console.log("delete windmill")
        }
        else if (item === 'Cancel') {

        }
}
);
// Menü öğesini sağ tıklama menüsüne ekle
contextMenuWindmill.appendChild(menuItem);
}
);
export function  showContextMenuWindmill(X, Y){
    contextMenuWindmill.style.left =  X + 'px';
    contextMenuWindmill.style.top =  Y + 'px';
    contextMenuWindmill.style.display = 'block';
    controls.enabled = false;
    //close context menu when click outside
    window.addEventListener('click', function(e){
        if (document.getElementById('contextMenu').contains(e.target)){
            // Clicked in box
        } else{
            // Clicked outside the box
            contextMenuWindmill.style.display = 'none';
            controls.enabled = true;
            //stop listening for mouse click
            window.removeEventListener('click', function(e){});
        }
    });
    //close other context menus
    contextMenuTerrain.style.display = 'none';
    contextMenuGeneral.style.display = 'none';
    contextMenuHome.style.display = 'none';
    contextMenuBattery.style.display = 'none';
}

///home context menu

export var contextMenuHome = document.createElement('div');
contextMenuHome.id = 'contextMenu';
document.body.appendChild(contextMenuHome);
var contextMenuHomeMenuItems = [ `Delete`,`On Light`,`Off Light`,`Cancel` ];

contextMenuHomeMenuItems.forEach(function (item) {

    var menuItem = document.createElement('div');
    menuItem.textContent = item;

    // Menü öğesine tıklanma olayını ekle

    menuItem.addEventListener('click', function (event) {
            // event.stopPropagation();
            event.preventDefault();

        controls.enabled = true;
        console.log('Tıklanan: ' + item);

        if (item === 'Delete') {
            removeHome(objectBaseTemp);
            console.log("delete windmill")
        }
        else if (item === 'Cancel') {

        }
        else if (item === 'On Light') {
            openLight(objectBaseTemp)

        }
        else if (item === 'Off Light') {
            closeLight(objectBaseTemp)
        }


}
);
// Menü öğesini sağ tıklama menüsüne ekle
contextMenuHome.appendChild(menuItem);
}
);
export function  showContextMenuHome(X, Y){
    contextMenuHome.style.left =  X + 'px';
    contextMenuHome.style.top =  Y + 'px';
    contextMenuHome.style.display = 'block';
    controls.enabled = false;
    //close context menu when click outside
    window.addEventListener('click', function(e){
        if (document.getElementById('contextMenu').contains(e.target)){
            // Clicked in box
        } else{
            // Clicked outside the box
            contextMenuHome.style.display = 'none';
            controls.enabled = true;
            //stop listening for mouse click
            window.removeEventListener('click', function(e){});
        }
    });
    //close other context menus
    contextMenuTerrain.style.display = 'none';
    contextMenuBattery.style.display = 'none';
    contextMenuWindmill.style.display = 'none';
    contextMenuGeneral.style.display = 'none';
}

// give me a general context menu with just delete and cancel

export var contextMenuGeneral = document.createElement('div');
contextMenuGeneral.id = 'contextMenu';
document.body.appendChild(contextMenuGeneral);
var contextMenuGeneralMenuItems = [ `Delete`,`Cancel` ];

contextMenuGeneralMenuItems.forEach(function (item) {
    var menuItem = document.createElement('div');
    menuItem.textContent = item;

    // Menü öğesine tıklanma olayını ekle
    menuItem.addEventListener('click', function (event) {
        event.stopPropagation();

        // Tıklanan seçeneğe özel fonksiyonu burada çağırabilirsiniz
        controls.enabled = true;
        console.log('Tıklanan: ' + item);

        if (item === 'Delete') {    
            if(objectBaseTemp.userData.type === "stone"){
                removeStone(objectBaseTemp);
                console.log("delete stone");
            }
            else if(objectBaseTemp.userData.type === "tree"){
                //remove windmill
                removeTree(objectBaseTemp);
                console.log("delete tree");
            }
        }
        else if (item === 'Cancel') {

        }
        contextMenuGeneral.style.display = 'none';
    });


    contextMenuGeneral.appendChild(menuItem);
}
);

export function  showContextMenuGeneral(X, Y){
    contextMenuGeneral.style.left =  X + 'px';
    contextMenuGeneral.style.top =  Y + 'px';
    contextMenuGeneral.style.display = 'block';
    controls.enabled = false;
    //close context menu when click outside
    window.addEventListener('click', function(e){
        if (document.getElementById('contextMenu').contains(e.target)){
            console.log("clicked inside")
        } else{
            // Clicked outside the box
            contextMenuGeneral.style.display = 'none';
            controls.enabled = true;
            window.removeEventListener('click', function(e){});

        }
    });
    //close other context menus
    contextMenuTerrain.style.display = 'none';
    contextMenuWindmill.style.display = 'none';
    contextMenuBattery.style.display = 'none';
    contextMenuHome.style.display = 'none';
}
