"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.DvbChannels = void 0;
exports.parseDvbv5ChannelsConf = parseDvbv5ChannelsConf;
exports.loadChannelsConf = loadChannelsConf;
exports.readChannelsConf = readChannelsConf;
exports.findChannelParams = findChannelParams;
const fs = __importStar(require("fs"));
const ascii_1 = require("./ascii");
const constants_1 = require("./constants");
const DvbSat_1 = require("./DvbSat");
const DELIVERY_SYSTEMS = new Map([
    ["ISDBT", constants_1.SYS.ISDBT],
    ["ISDBS", constants_1.SYS.ISDBS]
]);
const ENTRY_KEYS = new Set(["SERVICE_ID", "VIDEO_PID", "AUDIO_PID", "CHANNEL", "VCHANNEL", "NETWORK_ID", "TRANSPORT_ID"]);
const NUMERIC_KEYS = {
    FREQUENCY: constants_1.DTV.FREQUENCY,
    BANDWIDTH_HZ: constants_1.DTV.BANDWIDTH_HZ,
    SYMBOL_RATE: constants_1.DTV.SYMBOL_RATE,
    STREAM_ID: constants_1.DTV.STREAM_ID
};
const cache = new Map();
function fileVersion(stat) {
    return `${stat.mtimeMs}:${stat.ctimeMs}:${stat.size}:${stat.ino}`;
}
const INT64_MAX = (1n << 63n) - 1n;
const INT64_MIN = -(1n << 63n);
function clampInt64(value) {
    return value > INT64_MAX ? INT64_MAX : value < INT64_MIN ? INT64_MIN : value;
}
class DvbChannels {
    _entries;
    constructor(_entries) {
        this._entries = _entries;
    }
    get(name) {
        return this._entries.find(entry => entry.name === name)?.params;
    }
    find(channel, byFrequency) {
        let entry = this._entries.find(e => e.name === channel || e.vchannel === channel);
        if (!entry) {
            const lower = (0, ascii_1.toAsciiLowerCase)(channel);
            entry = this._entries.find(e => e.name !== null && (0, ascii_1.toAsciiLowerCase)(e.name) === lower);
        }
        if (!entry && byFrequency) {
            const frequency = /^[ \t\n\v\f\r]*([+-]?\d+)/.exec(channel);
            const value = frequency ? Number(BigInt.asUintN(32, clampInt64(BigInt(frequency[1])))) : 0;
            if (value !== 0) {
                entry = this._entries.find(e => e.params.properties.find(([cmd]) => cmd === constants_1.DTV.FREQUENCY)?.[1] === value);
            }
        }
        return entry?.params;
    }
}
exports.DvbChannels = DvbChannels;
function parseDvbv5ChannelsConf(text) {
    const entries = [];
    let started = false;
    let name = null;
    let vchannel = null;
    let deliverySystem = null;
    let properties = [];
    let sat = {};
    let keys = new Set();
    const label = () => name ?? "CHANNEL";
    const commit = () => {
        if (started === false) {
            return;
        }
        if (deliverySystem === null) {
            throw new Error(`DELIVERY_SYSTEM is missing in [${label()}]`);
        }
        if (keys.has("FREQUENCY") === false) {
            throw new Error(`FREQUENCY is missing in [${label()}]`);
        }
        entries.push({ name, vchannel, params: { deliverySystem, properties, ...sat } });
    };
    for (const rawLine of text.split("\n")) {
        const line = rawLine.replace(/^[ \t]+/, "");
        if (line === "" || line.startsWith("#")) {
            continue;
        }
        const section = /^\[([^\]]*)\]/.exec(line);
        if (section) {
            if (section[1] === "") {
                throw new Error(`invalid line: ${line}`);
            }
            commit();
            started = true;
            name = ((0, ascii_1.toAsciiUpperCase)(section[1]) === "CHANNEL" ? "" : section[1]).replace(/^[ \t]+/, "") || null;
            vchannel = null;
            deliverySystem = null;
            properties = [];
            sat = {};
            keys = new Set();
            continue;
        }
        const pair = /^([A-Za-z0-9_]+)[ \t]+=[ \t]*([^]*)$/.exec(line);
        if (!pair || started === false) {
            throw new Error(`invalid line: ${line}`);
        }
        const [, key, value] = pair;
        if (value === "" || /[ \t\v\f\r]$/.test(value)) {
            throw new Error(`invalid value of ${key} in [${label()}]`);
        }
        if (keys.has(key)) {
            throw new Error(`duplicate property ${key} in [${label()}]`);
        }
        keys.add(key);
        const lnb = key === "LNB" ? (0, DvbSat_1.findLnb)(value) : null;
        const polarization = key === "POLARIZATION" ? DvbSat_1.POLARIZATION_NAMES[(0, ascii_1.toAsciiUpperCase)(value)] : undefined;
        if (key === "DELIVERY_SYSTEM") {
            if (DELIVERY_SYSTEMS.has(value) === false) {
                throw new Error(`unsupported DELIVERY_SYSTEM ${value} in [${label()}]`);
            }
            deliverySystem = DELIVERY_SYSTEMS.get(value);
        }
        else if (NUMERIC_KEYS[key] !== undefined && /^\d+$/.test(value) && parseInt(value, 10) <= 0xFFFFFFFF) {
            properties.push([NUMERIC_KEYS[key], parseInt(value, 10)]);
        }
        else if (lnb !== null) {
            sat.lnb = lnb;
        }
        else if (polarization !== undefined) {
            sat.polarization = polarization;
        }
        else if (key === "SAT_NUMBER" && /^-?\d+$/.test(value)) {
            sat.satNumber = parseInt(value, 10);
        }
        else if ((key === "DISEQC_WAIT" || key === "FREQ_BPF") && /^\d+$/.test(value)) {
        }
        else if (key === "VCHANNEL") {
            vchannel = value;
        }
        else if (ENTRY_KEYS.has(key) || key.startsWith("PID_")) {
        }
        else {
            throw new Error(`unsupported property ${key} = ${value} in [${label()}]`);
        }
    }
    commit();
    return new DvbChannels(entries);
}
function loadChannelsConf(confPath) {
    const version = fileVersion(fs.statSync(confPath));
    const cached = cache.get(confPath);
    if (cached && cached.version === version) {
        return cached.channels;
    }
    return cacheChannels(confPath, version, fs.readFileSync(confPath, "utf8"));
}
async function readChannelsConf(confPath) {
    const version = fileVersion(await fs.promises.stat(confPath));
    const cached = cache.get(confPath);
    if (cached && cached.version === version) {
        return cached.channels;
    }
    return cacheChannels(confPath, version, await fs.promises.readFile(confPath, "utf8"));
}
function cacheChannels(confPath, version, text) {
    const channels = parseDvbv5ChannelsConf(text);
    cache.set(confPath, { version, channels });
    return channels;
}
function findChannelParams(channels, channel, confPath, byFrequency = false) {
    const params = channels.find(channel, byFrequency);
    if (!params) {
        throw new Error(`channel ${channel} is not found in ${confPath}`);
    }
    return params;
}
//# sourceMappingURL=DvbChannelConf.js.map