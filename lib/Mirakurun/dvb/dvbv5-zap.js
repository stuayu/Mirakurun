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
exports.parseDvbv5ZapCommand = parseDvbv5ZapCommand;
const path = __importStar(require("path"));
const common = __importStar(require("../common"));
const ascii_1 = require("./ascii");
const constants_1 = require("./constants");
const DvbSat_1 = require("./DvbSat");
const IGNORABLE_FLAGS = {
    P: "all-pids",
    r: "record",
    s: "silence",
    v: "verbose",
    N: "non-numan"
};
const VALUE_OPTIONS = {
    a: "adapter",
    f: "frontend",
    d: "demux",
    c: "channels",
    I: "input-format",
    o: "output",
    l: "lnbf",
    S: "sat_number",
    U: "freq_bpf",
    W: "wait",
    w: "lna"
};
function parseDvbv5ZapCommand(command, dvbDevicePath) {
    const { command: bin, args } = common.parseCommandForSpawn(command);
    if (path.basename(bin) !== "dvbv5-zap") {
        return null;
    }
    const flags = new Set();
    const values = {};
    const positionals = [];
    for (let i = 0; i < args.length; i++) {
        const arg = args[i];
        if (arg.startsWith("--")) {
            const [longName, inlineValue] = splitOnce(arg.slice(2), "=");
            const short = findShortName(longName);
            if (short === null) {
                throw new Error(`unsupported option \`${arg}\``);
            }
            if (VALUE_OPTIONS[short]) {
                values[short] = inlineValue ?? args[++i];
            }
            else if (inlineValue !== undefined) {
                throw new Error(`unexpected value of \`--${longName}\``);
            }
            else {
                flags.add(short);
            }
            continue;
        }
        if (arg.startsWith("-") && arg.length > 1) {
            for (let j = 1; j < arg.length; j++) {
                const short = arg[j];
                if (VALUE_OPTIONS[short]) {
                    values[short] = j + 1 < arg.length ? arg.slice(j + 1) : args[++i];
                    break;
                }
                if (!IGNORABLE_FLAGS[short]) {
                    throw new Error(`unsupported option \`-${short}\``);
                }
                flags.add(short);
            }
            continue;
        }
        positionals.push(arg);
    }
    for (const [short, value] of Object.entries(values)) {
        if (value === undefined) {
            throw new Error(`missing value of \`-${short}\``);
        }
        if (/<[^>]*>/.test(value)) {
            throw new Error(`template variable in \`-${short} ${value}\``);
        }
    }
    if (positionals.length !== 1 || positionals[0] !== "<channel>") {
        throw new Error(`the channel argument must be only \`<channel>\``);
    }
    if (!flags.has("P")) {
        throw new Error("`-P` is required");
    }
    if (values.I !== undefined && (0, ascii_1.toAsciiUpperCase)(values.I) !== "DVBV5") {
        throw new Error(`unsupported input format \`${values.I}\``);
    }
    if (values.o !== undefined && values.o !== "-") {
        throw new Error(`output to file \`${values.o}\``);
    }
    if (values.c === undefined) {
        throw new Error("`-c` is required");
    }
    const adapter = parseIndex("a", values.a);
    const frontend = parseIndex("f", values.f);
    const demux = parseIndex("d", values.d);
    const dvr = demux;
    if (dvbDevicePath && path.resolve(dvbDevicePath) !== `/dev/dvb/adapter${adapter}/dvr${dvr}`) {
        throw new Error(`dvbDevicePath \`${dvbDevicePath}\` does not match the adapter and demux`);
    }
    let lnb = null;
    if (values.l !== undefined) {
        lnb = (0, DvbSat_1.findLnb)(values.l);
        if (lnb === null) {
            throw new Error(`unknown LNBf \`${values.l}\``);
        }
    }
    if (values.S !== undefined && /^-?(0|[1-9]\d{0,8})$/.test(values.S) === false) {
        throw new Error(`invalid value of \`-S ${values.S}\``);
    }
    return {
        adapter,
        frontend,
        demux,
        dvr,
        channelsConfPath: path.resolve(values.c),
        channelByFrequency: flags.has("r") === false && values.o === undefined,
        lnb,
        satNumber: values.S === undefined ? -1 : parseInt(values.S, 10),
        diseqcWait: parseIndex("W", values.W),
        freqBpf: parseIndex("U", values.U),
        lna: parseLna(values.w)
    };
}
function parseLna(value) {
    if (value === undefined || (0, ascii_1.toAsciiLowerCase)(value) === "auto") {
        return constants_1.LNA_AUTO;
    }
    if ((0, ascii_1.toAsciiLowerCase)(value) === "on") {
        return 1;
    }
    if ((0, ascii_1.toAsciiLowerCase)(value) === "off") {
        return 0;
    }
    if (isDecimal(value.replace(/^-/, "")) === false) {
        throw new Error(`invalid value of \`-w ${value}\``);
    }
    const n = parseInt(value, 10);
    return n === 0 ? 0 : n > 0 ? 1 : constants_1.LNA_AUTO;
}
function findShortName(longName) {
    for (const table of [IGNORABLE_FLAGS, VALUE_OPTIONS]) {
        for (const short in table) {
            if (table[short] === longName) {
                return short;
            }
        }
    }
    return null;
}
function splitOnce(str, separator) {
    const index = str.indexOf(separator);
    return index === -1 ? [str, undefined] : [str.slice(0, index), str.slice(index + 1)];
}
function parseIndex(short, value) {
    if (value === undefined) {
        return 0;
    }
    if (isDecimal(value) === false) {
        throw new Error(`invalid value of \`-${short} ${value}\``);
    }
    return parseInt(value, 10);
}
function isDecimal(value) {
    return /^(0|[1-9]\d{0,8})$/.test(value);
}
//# sourceMappingURL=dvbv5-zap.js.map