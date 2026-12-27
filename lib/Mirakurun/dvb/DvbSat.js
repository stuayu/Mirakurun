"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.POLARIZATION_NAMES = exports.POLARIZATION = void 0;
exports.findLnb = findLnb;
exports.getSatTuning = getSatTuning;
const ascii_1 = require("./ascii");
const constants_1 = require("./constants");
exports.POLARIZATION = {
    OFF: 0,
    H: 1,
    V: 2,
    L: 3,
    R: 4
};
exports.POLARIZATION_NAMES = {
    OFF: exports.POLARIZATION.OFF,
    HORIZONTAL: exports.POLARIZATION.H,
    VERTICAL: exports.POLARIZATION.V,
    LEFT: exports.POLARIZATION.L,
    RIGHT: exports.POLARIZATION.R
};
function range(low, high, lo, rangeswitch = 0, pol = exports.POLARIZATION.OFF) {
    return { low, high, lo, rangeswitch, pol };
}
const { H, V, L, R } = exports.POLARIZATION;
const LNBS = [
    { alias: "EXTENDED", freqRanges: [range(10700, 11700, 9750, 11700), range(11700, 12750, 10600)] },
    { alias: "UNIVERSAL", freqRanges: [range(10800, 11800, 9750, 11700), range(11600, 12700, 10600)] },
    { alias: "DBS", freqRanges: [range(12200, 12700, 11250)] },
    { alias: "STANDARD", freqRanges: [range(10945, 11450, 10000)] },
    { alias: "L10700", freqRanges: [range(11750, 12750, 10700)] },
    { alias: "L10750", freqRanges: [range(11700, 12200, 10750)] },
    { alias: "L11300", freqRanges: [range(12250, 12750, 11300)] },
    { alias: "ENHANCED", freqRanges: [range(10700, 11700, 9750)] },
    { alias: "QPH031", freqRanges: [range(11700, 12200, 10750, 12200), range(12200, 12700, 11250)] },
    { alias: "C-BAND", freqRanges: [range(3700, 4200, 5150)] },
    { alias: "C-MULT", freqRanges: [range(3700, 4200, 5150, 0, R), range(3700, 4200, 5750, 0, L)] },
    { alias: "DISHPRO", freqRanges: [range(12200, 12700, 11250, 0, V), range(12200, 12700, 14350, 0, H)] },
    { alias: "110BS", freqRanges: [range(11710, 12751, 10678)] },
    { alias: "STACKED-BRASILSAT", freqRanges: [range(10700, 11700, 9710, 0, H), range(10700, 11700, 9750, 0, H)] },
    { alias: "OI-BRASILSAT", freqRanges: [range(10950, 11200, 10000, 11700), range(11800, 12200, 10445)] },
    { alias: "AMAZONAS", freqRanges: [range(11037, 11450, 9670, 0, V), range(11770, 12070, 9922, 0, H), range(10950, 11280, 10000, 0, H)] },
    { alias: "AMAZONAS", freqRanges: [range(11037, 11360, 9670, 0, V), range(11780, 12150, 10000, 0, H), range(10950, 11280, 10000, 0, H)] },
    { alias: "GVT-BRASILSAT", freqRanges: [range(11010, 11067, 12860, 0, V), range(11704, 11941, 13435, 0, V), range(10962, 11199, 13112, 0, H), range(11704, 12188, 13138, 0, H)] }
];
function findLnb(alias) {
    const upper = (0, ascii_1.toAsciiUpperCase)(alias);
    return LNBS.find(lnb => lnb.alias === upper) || null;
}
function getSatTuning(deliverySystem, frequency, polarization, options) {
    const { lnb } = options;
    if (lnb === null || frequency === 0) {
        return null;
    }
    const ranges = lnb.freqRanges;
    const inRange = (r) => frequency >= r.low * 1000 && frequency <= r.high * 1000;
    let highBand = false;
    let offset;
    let scr = 0;
    if (ranges.length === 1) {
        offset = ranges[0].lo * 1000;
    }
    else if (ranges[0].pol !== exports.POLARIZATION.OFF) {
        const found = ranges.find(r => inRange(r) && r.pol === polarization);
        if (!found) {
            return null;
        }
        offset = found.lo * 1000;
    }
    else {
        let j = ranges.findIndex(inRange);
        if (j === -1) {
            return null;
        }
        if (ranges[j].rangeswitch !== 0 && frequency > ranges[j].rangeswitch * 1000 && j + 1 < ranges.length) {
            j++;
        }
        highBand = j !== 0;
        if (options.freqBpf !== 0) {
            scr = (Math.floor((Math.floor(frequency / 1000) + options.freqBpf + 2) / 4) - 350) & 0xFFFF;
            offset = (scr + 350) * 4 * 1000;
        }
        else {
            offset = ranges[j].lo * 1000;
        }
    }
    return {
        frequency: (frequency - offset) >>> 0,
        sec: getSecCommands(deliverySystem, polarization, options, lnb, highBand, scr)
    };
}
function getSecCommands(deliverySystem, polarization, options, lnb, isHighBand, scr) {
    const { satNumber } = options;
    if (satNumber < 0 && scr !== 0) {
        return null;
    }
    let highBand = isHighBand;
    let polV = polarization === exports.POLARIZATION.V || polarization === exports.POLARIZATION.R;
    let voltage18 = false;
    let tone = false;
    if (lnb.freqRanges[0].rangeswitch === 0) {
        polV = false;
        highBand = true;
        voltage18 = deliverySystem === constants_1.SYS.ISDBS;
    }
    else if (satNumber < 2) {
        voltage18 = !polV;
        tone = highBand;
    }
    let diseqc = null;
    if (satNumber >= 0) {
        let command;
        if (scr === 0) {
            command = [0xE0, 0x10, 0x38, 0xF0 | (highBand ? 1 : 0) | (polV ? 0 : 2) | ((satNumber & 0x3) << 2)];
        }
        else {
            const data0 = ((scr >> 8) & 0x03) | ((satNumber & 0x7) << 5) | (highBand ? 0 : 4) | (polV ? 8 : 0) | ((satNumber & 0x8) ? 16 : 0);
            command = [0xE0, 0x10, 0x5A, data0 & 0xFF, scr & 0xFF];
        }
        diseqc = {
            command,
            burst: satNumber < 2 ? (satNumber === 0 ? constants_1.SEC_MINI.A : constants_1.SEC_MINI.B) : null,
            wait: options.diseqcWait
        };
    }
    return {
        voltage: voltage18 ? constants_1.SEC_VOLTAGE.V18 : constants_1.SEC_VOLTAGE.V13,
        tone,
        diseqc
    };
}
//# sourceMappingURL=DvbSat.js.map