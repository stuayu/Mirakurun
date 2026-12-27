"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.toAsciiLowerCase = toAsciiLowerCase;
exports.toAsciiUpperCase = toAsciiUpperCase;
function toAsciiLowerCase(str) {
    return str.replace(/[A-Z]/g, c => String.fromCharCode(c.charCodeAt(0) + 32));
}
function toAsciiUpperCase(str) {
    return str.replace(/[a-z]/g, c => String.fromCharCode(c.charCodeAt(0) - 32));
}
//# sourceMappingURL=ascii.js.map