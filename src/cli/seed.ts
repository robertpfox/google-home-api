import { seedFromSnapshot } from "../sync/seed.js";

const result = seedFromSnapshot();
console.log("Seeded FoxHome database from browser snapshot:");
console.log(`  Rooms: ${result.rooms}`);
console.log(`  Devices: ${result.devices}`);
console.log(`  Automations: ${result.automations}`);
