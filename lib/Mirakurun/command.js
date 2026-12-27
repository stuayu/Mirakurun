"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.parseCommandForSpawn = parseCommandForSpawn;
function parseCommandForSpawn(cmdString) {
    let inQuote = false;
    let quoteChar = "";
    let current = "";
    const parts = [];
    for (let i = 0; i < cmdString.length; i++) {
        const char = cmdString[i];
        if ((char === `"` || char === `'`) && (!inQuote || char === quoteChar)) {
            inQuote = !inQuote;
            quoteChar = inQuote ? char : "";
        }
        else if (char === " " && !inQuote) {
            if (current) {
                parts.push(current);
                current = "";
            }
        }
        else {
            current += char;
        }
    }
    if (current) {
        parts.push(current);
    }
    if (parts.length === 0) {
        throw new Error("Invalid command string");
    }
    const result = {
        command: parts[0],
        args: parts.slice(1)
    };
    return result;
}
//# sourceMappingURL=command.js.map