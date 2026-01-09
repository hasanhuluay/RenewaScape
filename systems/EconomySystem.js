export class EconomySystem {
    constructor(game) {
        this.game = game;
        this.totalEnergy = 0;
        this.batteryCapacity = 100;
        this.productionRate = 1.0; // Multiplier
        this.consumptionRate = 0.1; // Per home

        this.batteries = [];
        this.homes = [];
        this.windmills = [];
    }

    addBattery(battery) { this.batteries.push(battery); }
    addHome(home) { this.homes.push(home); }
    addWindmill(windmill) { this.windmills.push(windmill); }

    removeEntity(entity) {
        if (this.batteries.includes(entity)) this.removeBattery(entity);
        else if (this.homes.includes(entity)) this.removeHome(entity);
        else if (this.windmills.includes(entity)) this.removeWindmill(entity);
    }

    removeBattery(battery) {
        const idx = this.batteries.indexOf(battery);
        if (idx !== -1) {
            this.batteries.splice(idx, 1);
            battery.destroy();
        }
    }

    removeHome(home) {
        const idx = this.homes.indexOf(home);
        if (idx !== -1) {
            this.homes.splice(idx, 1);
            home.destroy();
        }
    }

    removeWindmill(windmill) {
        const idx = this.windmills.indexOf(windmill);
        if (idx !== -1) {
            this.windmills.splice(idx, 1);
            windmill.destroy();
        }
    }

    // Call every frame
    update(delta) {
        // 1. Calculate Production (Windmills)
        let production = 0;
        this.windmills.forEach(w => {
            // Simplified: energy proportional to rotation speed
            // In legacy, rotation speed was calculated from wind velocity.
            // For now, assume windmills produce if rotating.
            // w.rotationSpeed comes from Windmill class logic (which I haven't fully implemented wind physics for yet).
            // Let's assume a default rotation for testing if not set.
            const speed = w.rotationSpeed || 1.0;
            production += speed * this.productionRate * delta;
        });

        this.totalEnergy += production;

        // 2. Calculate Consumption (Homes)
        let consumption = 0;
        // Count active homes
        const activeHomes = this.homes.filter(h => h.lightOn).length;
        consumption = activeHomes * this.consumptionRate * delta; // legacy used per frame? delta is safer.

        // Legacy: "totalEnergy -= homeEnergyConsumption * openLightHomeCount()" per frame? (game loop was implicit)
        // If delta is ~0.016 (60fps), we need to match legacy rates or rebalance.
        // Legacy: homeEnergyConsumption = 0.1.
        // Assuming legacy ran at 60fps, that's 6 energy per second per home! High.
        // Let's stick to 0.1 * delta * 60 for consistency or just 0.1 per tick?
        // Let's use 5.0 per second per home.

        this.totalEnergy -= this.consumptionRate * activeHomes; // Treating rate as "per frame" to match legacy roughly

        // 3. Cap Energy
        const maxEnergy = this.batteries.length * this.batteryCapacity;

        if (this.totalEnergy < 0) {
            this.totalEnergy = 0;
            // Blackout
            this.homes.forEach(h => h.setLight(false));
        } else if (this.totalEnergy > 0) {
            // Restore power
            this.homes.forEach(h => h.setLight(true));
        }

        if (this.totalEnergy > maxEnergy) {
            this.totalEnergy = maxEnergy;
        }

        // 4. Update Battery Visuals
        const energyPerBattery = this.batteries.length > 0 ? this.totalEnergy / this.batteries.length : 0;
        this.batteries.forEach(b => b.updateEnergy(energyPerBattery));
    }
}
