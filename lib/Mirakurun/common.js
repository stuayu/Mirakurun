"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.deepClone = exports.WhereQueryError = exports.channelTypes = exports.parseCommandForSpawn = void 0;
exports.rejectWhere = rejectWhere;
exports.updateObject = updateObject;
exports.sleep = sleep;
exports.stringifyJSONArray = stringifyJSONArray;
exports.getTimeFromMJD = getTimeFromMJD;
exports.getTimeFromBCD24 = getTimeFromBCD24;
exports.replaceCommandTemplate = replaceCommandTemplate;
const rfdc_1 = __importDefault(require("rfdc"));
var command_1 = require("./command");
Object.defineProperty(exports, "parseCommandForSpawn", { enumerable: true, get: function () { return command_1.parseCommandForSpawn; } });
exports.channelTypes = ["GR", "BS", "CS", "SKY", "NW1", "NW2", "NW3", "NW4", "NW5", "NW6", "NW7", "NW8", "NW9", "NW10",
    "NW11", "NW12", "NW13", "NW14", "NW15", "NW16", "NW17", "NW18", "NW19", "NW20",
    "NW21", "NW22", "NW23", "NW24", "NW25", "NW26", "NW27", "NW28", "NW29", "NW30",
    "NW31", "NW32", "NW33", "NW34", "NW35", "NW36", "NW37", "NW38", "NW39", "NW40",
    "BS4K", "CS4K"];
class WhereQueryError extends Error {
    code = "WHERE_QUERY";
    status = 400;
    constructor() {
        super("$where is not allowed");
        this.name = "WhereQueryError";
    }
}
exports.WhereQueryError = WhereQueryError;
function rejectWhere(query, seen) {
    if (query === null || typeof query !== "object") {
        return;
    }
    const visited = seen || new WeakSet();
    if (visited.has(query)) {
        return;
    }
    visited.add(query);
    for (const key in query) {
        if (key === "$where") {
            throw new WhereQueryError();
        }
        rejectWhere(query[key], visited);
    }
}
exports.deepClone = (0, rfdc_1.default)();
function updateObject(target, input) {
    let updated = false;
    for (const k in input) {
        if (Array.isArray(target[k]) && Array.isArray(input[k])) {
            updated = updateArray(target[k], input[k]) || updated;
            continue;
        }
        else if (target[k] === null && input[k] === null) {
            continue;
        }
        else if (typeof target[k] === "object" && typeof input[k] === "object") {
            updated = updateObject(target[k], input[k]) || updated;
            continue;
        }
        else if (target[k] === input[k]) {
            continue;
        }
        target[k] = input[k];
        updated = true;
    }
    return updated;
}
function updateArray(target, input) {
    const length = target.length;
    if (length !== input.length) {
        target.splice(0, length, ...input);
        return true;
    }
    let updated = false;
    for (let i = 0; i < length; i++) {
        if (Array.isArray(target[i]) && Array.isArray(input[i])) {
            updated = updateArray(target[i], input[i]) || updated;
            continue;
        }
        else if (target[i] === null && input[i] === null) {
            continue;
        }
        else if (typeof target[i] === "object" && typeof input[i] === "object") {
            updated = updateObject(target[i], input[i]) || updated;
            continue;
        }
        else if (target[i] === input[i]) {
            continue;
        }
        target[i] = input[i];
        updated = true;
    }
    return updated;
}
function sleep(ms) {
    return new Promise(resolve => {
        setTimeout(resolve, ms);
    });
}
const JSON_ARRAY_CHUNK_LENGTH = 32 * 1024;
function* stringifyJSONArray(...arrays) {
    let chunk = "[";
    let first = true;
    for (const array of arrays) {
        for (const item of array) {
            const json = JSON.stringify(item);
            if (json === undefined) {
                continue;
            }
            chunk += (first ? "" : ",") + json;
            first = false;
            if (chunk.length >= JSON_ARRAY_CHUNK_LENGTH) {
                yield chunk;
                chunk = "";
            }
        }
    }
    yield chunk + "]";
}
function getTimeFromMJD(buffer) {
    const mjd = (buffer[0] << 8) | buffer[1];
    const h = (buffer[2] >> 4) * 10 + (buffer[2] & 0x0F);
    const i = (buffer[3] >> 4) * 10 + (buffer[3] & 0x0F);
    const s = (buffer[4] >> 4) * 10 + (buffer[4] & 0x0F);
    return ((mjd - 40587) * 86400 + ((h - 9) * 60 * 60) + (i * 60) + s) * 1000;
}
function getTimeFromBCD24(buffer) {
    let time = ((buffer[0] >> 4) * 10 + (buffer[0] & 0x0F)) * 3600;
    time += ((buffer[1] >> 4) * 10 + (buffer[1] & 0x0F)) * 60;
    time += (buffer[2] >> 4) * 10 + (buffer[2] & 0x0F);
    return time * 1000;
}
function replaceCommandTemplate(template, vars) {
    return template.replace(/<([a-z0-9\-_\.]+)>/gi, (match, key) => {
        return vars[key] !== undefined ? String(vars[key]) : "";
    });
}
//# sourceMappingURL=common.js.map