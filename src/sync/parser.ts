export interface ParsedDevice {
  roomName: string;
  name: string;
  statusText: string;
  deviceType: string;
  brightnessPct: number | null;
  isOn: boolean | null;
  isLocked: boolean | null;
  isOffline: boolean;
  temperatureC: number | null;
  volumePct: number | null;
}

export interface ParsedAutomation {
  name: string;
  category: "household" | "personal";
  starterCount: number;
  actionCount: number;
  icon: string | null;
}

export interface ParsedSetting {
  category: string;
  key: string;
  value: unknown;
}

const DEVICE_STATUS_PATTERNS = [
  /^(.+?)\s+(\d+)\s+on\s+•\s+(\d+)%$/i,
  /^(.+?)\s+On\s+•\s+(\d+)%$/i,
  /^(.+?)\s+(\d+)\s+off$/i,
  /^(.+?)\s+Off$/i,
  /^(.+?)\s+Offline$/i,
  /^(.+?)\s+Locked\.?$/i,
  /^(.+?)\s+Playing\s+•\s+Volume\s+(\d+)%$/i,
  /^(.+?)\s+Stopped$/i,
  /^(.+?)\s+Loading$/i,
];

export function parseDeviceButtonLabel(label: string, roomName: string): ParsedDevice | null {
  const trimmed = label.trim();
  if (!trimmed || trimmed === "Expand device group") {
    return null;
  }

  let name = trimmed;
  let statusText = "";
  let brightnessPct: number | null = null;
  let isOn: boolean | null = null;
  let isLocked: boolean | null = null;
  let isOffline = false;
  let volumePct: number | null = null;
  let deviceType = "unknown";

  for (const pattern of DEVICE_STATUS_PATTERNS) {
    const match = trimmed.match(pattern);
    if (!match) continue;

    if (pattern.source.includes("on\\s+•")) {
      name = match[1].trim();
      statusText = `${match[2]} on • ${match[3]}%`;
      isOn = true;
      brightnessPct = Number(match[3]);
      deviceType = "light";
    } else if (pattern.source.includes("On\\s+•")) {
      name = match[1].trim();
      statusText = `On • ${match[2]}%`;
      isOn = true;
      brightnessPct = Number(match[2]);
      deviceType = "light";
    } else if (pattern.source.includes("\\s+off$")) {
      name = match[1].trim();
      statusText = `${match[2]} off`;
      isOn = false;
      deviceType = "light";
    } else if (pattern.source.includes("Off$")) {
      name = match[1].trim();
      statusText = "Off";
      isOn = false;
    } else if (pattern.source.includes("Offline")) {
      name = match[1].trim();
      statusText = "Offline";
      isOffline = true;
    } else if (pattern.source.includes("Locked")) {
      name = match[1].trim().replace(/\.$/, "");
      statusText = "Locked";
      isLocked = true;
      deviceType = "lock";
    } else if (pattern.source.includes("Playing")) {
      name = match[1].trim();
      statusText = `Playing • Volume ${match[2]}%`;
      volumePct = Number(match[2]);
      deviceType = "speaker";
    } else if (pattern.source.includes("Stopped")) {
      name = match[1].trim();
      statusText = "Stopped";
      deviceType = "vacuum";
    } else if (pattern.source.includes("Loading")) {
      name = match[1].trim();
      statusText = "Loading";
    }
    break;
  }

  if (name.toLowerCase().includes("lock")) {
    deviceType = "lock";
  } else if (name.toLowerCase().includes("speaker") || name.toLowerCase().includes("display")) {
    deviceType = "speaker";
  } else if (name.toLowerCase().includes("camera") || name.toLowerCase().includes("doorbell")) {
    deviceType = "camera";
  } else if (name.toLowerCase().includes("thermostat") || name.toLowerCase().includes("tile")) {
    deviceType = "climate";
  } else if (name.toLowerCase().includes("lights") || name.toLowerCase().includes("light")) {
    deviceType = "light";
  }

  return {
    roomName,
    name,
    statusText: statusText || trimmed,
    deviceType,
    brightnessPct,
    isOn,
    isLocked,
    isOffline,
    temperatureC: null,
    volumePct,
  };
}

export function parseAutomationCard(text: string, category: "household" | "personal"): ParsedAutomation | null {
  const match = text.match(/^(.+?)\s+(\d+)\s+starter[s]?\s+•\s+(\d+)\s+action[s]?/i);
  if (!match) return null;

  return {
    name: match[1].trim(),
    category,
    starterCount: Number(match[2]),
    actionCount: Number(match[3]),
    icon: null,
  };
}
