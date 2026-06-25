import { config } from "../config.js";
import { getDb } from "../db/index.js";
import { persistSync } from "./scraper.js";
import type { ParsedAutomation, ParsedDevice } from "./parser.js";

const ROOMS = [
  "Ambience", "Backyard", "Default", "Den", "Dining Room", "Eda Closet", "Entry",
  "Entryway", "Front Yard", "Garage", "Guest Bath", "Guest Bedroom", "Guest Hallway",
  "Kitchen Bar", "Kitchen Top", "Laundry closet's", "Laundry room", "Living room",
  "Living Room", "Master", "Master Ambience", "Master Bath", "Outside",
  "Outside Front and Back Lights", "Outside Front Door", "Pantry", "Patio", "Piano",
  "Pool", "Rob Closet", "Taner Bedroom", "Tiki Bar christmas", "Waterfall and lanterns zone",
];

const DEVICES: ParsedDevice[] = [
  { roomName: "Ambience", name: "Ambience Lights", statusText: "3 on • 0%", deviceType: "light", brightnessPct: 0, isOn: true, isLocked: null, isOffline: false, temperatureC: null, volumePct: null },
  { roomName: "Backyard", name: "Backwater", statusText: "Off", deviceType: "unknown", brightnessPct: null, isOn: false, isLocked: null, isOffline: false, temperatureC: null, volumePct: null },
  { roomName: "Default", name: "MasterB", statusText: "On • 100%", deviceType: "light", brightnessPct: 100, isOn: true, isLocked: null, isOffline: false, temperatureC: null, volumePct: null },
  { roomName: "Den", name: "Den Lights", statusText: "2 off", deviceType: "light", brightnessPct: null, isOn: false, isLocked: null, isOffline: false, temperatureC: null, volumePct: null },
  { roomName: "Den", name: "Den speaker", statusText: "Playing • Volume 10%", deviceType: "speaker", brightnessPct: null, isOn: null, isLocked: null, isOffline: false, temperatureC: null, volumePct: 10 },
  { roomName: "Dining Room", name: "Dining Room Lights", statusText: "3 on • 100%", deviceType: "light", brightnessPct: 100, isOn: true, isLocked: null, isOffline: false, temperatureC: null, volumePct: null },
  { roomName: "Eda Closet", name: "Eda Closet Lights", statusText: "2 off", deviceType: "light", brightnessPct: null, isOn: false, isLocked: null, isOffline: false, temperatureC: null, volumePct: null },
  { roomName: "Entry", name: "Entry Lights", statusText: "4 off", deviceType: "light", brightnessPct: null, isOn: false, isLocked: null, isOffline: false, temperatureC: null, volumePct: null },
  { roomName: "Entry", name: "Entry doorbell", statusText: "Live", deviceType: "camera", brightnessPct: null, isOn: null, isLocked: null, isOffline: false, temperatureC: null, volumePct: null },
  { roomName: "Living Room", name: "Living Room Lock", statusText: "Locked", deviceType: "lock", brightnessPct: null, isOn: null, isLocked: true, isOffline: false, temperatureC: null, volumePct: null },
  { roomName: "Living Room", name: "Living Room Lights", statusText: "5 on • 100%", deviceType: "light", brightnessPct: 100, isOn: true, isLocked: null, isOffline: false, temperatureC: null, volumePct: null },
  { roomName: "Master", name: "Master Lights", statusText: "3 on • 71%", deviceType: "light", brightnessPct: 71, isOn: true, isLocked: null, isOffline: false, temperatureC: null, volumePct: null },
  { roomName: "Master", name: "Vacuum", statusText: "Stopped", deviceType: "vacuum", brightnessPct: null, isOn: null, isLocked: null, isOffline: false, temperatureC: null, volumePct: null },
  { roomName: "Outside Front Door", name: "Outside Front Door Lights", statusText: "1 on • 10%", deviceType: "light", brightnessPct: 10, isOn: true, isLocked: null, isOffline: false, temperatureC: null, volumePct: null },
  { roomName: "Piano", name: "Piano Lights", statusText: "3 on • 100%", deviceType: "light", brightnessPct: 100, isOn: true, isLocked: null, isOffline: false, temperatureC: null, volumePct: null },
  { roomName: "Kitchen Bar", name: "Kitchen Bar Lights", statusText: "3 on • 100%", deviceType: "light", brightnessPct: 100, isOn: true, isLocked: null, isOffline: false, temperatureC: null, volumePct: null },
  { roomName: "Kitchen Top", name: "Kitchen Top Lights", statusText: "6 on • 100%", deviceType: "light", brightnessPct: 100, isOn: true, isLocked: null, isOffline: false, temperatureC: null, volumePct: null },
];

const AUTOMATIONS: ParsedAutomation[] = [
  { name: "Turn off all lights", category: "household", starterCount: 1, actionCount: 4, icon: null },
  { name: "Bedtime", category: "personal", starterCount: 1, actionCount: 0, icon: null },
  { name: "Commuting home", category: "personal", starterCount: 1, actionCount: 2, icon: null },
  { name: "Commuting to work", category: "personal", starterCount: 1, actionCount: 4, icon: null },
  { name: "Cool", category: "personal", starterCount: 1, actionCount: 0, icon: null },
  { name: "Dim Lights", category: "personal", starterCount: 1, actionCount: 6, icon: null },
  { name: "Fireplace", category: "personal", starterCount: 1, actionCount: 0, icon: null },
  { name: "Fireplace off", category: "personal", starterCount: 1, actionCount: 0, icon: null },
  { name: "Good morning", category: "personal", starterCount: 1, actionCount: 2, icon: null },
  { name: "I'm home", category: "personal", starterCount: 1, actionCount: 1, icon: null },
  { name: "Landscape", category: "personal", starterCount: 1, actionCount: 0, icon: null },
  { name: "Lights", category: "personal", starterCount: 1, actionCount: 9, icon: null },
  { name: "Play Ocean", category: "personal", starterCount: 1, actionCount: 2, icon: null },
  { name: "Play some music", category: "personal", starterCount: 1, actionCount: 1, icon: null },
  { name: "Sleep", category: "personal", starterCount: 1, actionCount: 1, icon: null },
  { name: "Turn off Taner", category: "personal", starterCount: 2, actionCount: 2, icon: null },
  { name: "Warmer", category: "personal", starterCount: 1, actionCount: 0, icon: null },
];

export function seedFromSnapshot(): ReturnType<typeof persistSync> {
  const settings = [
    { category: "account", key: "google_account", value: "Robert Fox (robertpfox@gmail.com)" },
    { category: "home", key: "home_name", value: config.googleHomeName },
    { category: "home", key: "home_id", value: config.googleHomeId },
    { category: "home", key: "base_url", value: config.homeBaseUrl },
    { category: "subscription", key: "google_home_premium", value: "true" },
    { category: "sync", key: "source", value: "browser_snapshot_seed" },
  ];

  for (const room of ROOMS) {
    if (!DEVICES.some((d) => d.roomName === room)) {
      // ensure room exists even without devices in seed
    }
  }

  return persistSync(DEVICES, AUTOMATIONS, settings);
}

if (import.meta.url === `file://${process.argv[1]?.replace(/\\/g, "/")}`) {
  const result = seedFromSnapshot();
  console.log("Seeded database:", result);
}
