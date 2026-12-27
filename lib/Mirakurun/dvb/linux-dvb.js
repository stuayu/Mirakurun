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
exports.requests = exports.sizes = void 0;
exports.getPendingIoctlCount = getPendingIoctlCount;
exports.ioctl = ioctl;
exports.setProperties = setProperties;
exports.getDeliverySystem = getDeliverySystem;
exports.setPesFilter = setPesFilter;
exports.setBufferSize = setBufferSize;
exports.setVoltage = setVoltage;
exports.setTone = setTone;
exports.sendDiseqcBurst = sendDiseqcBurst;
exports.sendDiseqcCommand = sendDiseqcCommand;
const util = __importStar(require("util"));
const constants_1 = require("./constants");
const koffi = require("koffi");
const SUPPORTED_ARCHS = ["x64", "ia32", "arm", "arm64", "riscv64", "loong64"];
if (SUPPORTED_ARCHS.includes(process.arch) === false) {
    throw new Error(`Linux DVB API is not supported on ${process.arch}`);
}
const dtvStats = koffi.pack({
    scale: "uint8",
    value: "int64"
});
const dtvFeStats = koffi.pack({
    len: "uint8",
    stat: koffi.array(dtvStats, constants_1.MAX_DTV_STATS)
});
const dtvPropertyBuffer = koffi.struct({
    data: koffi.array("uint8", 32),
    len: "uint32",
    reserved1: koffi.array("uint32", 3),
    reserved2: "void *"
});
const dtvProperty = koffi.pack({
    cmd: "uint32",
    reserved: koffi.array("uint32", 3),
    u: koffi.union({
        data: "uint32",
        st: dtvFeStats,
        buffer: dtvPropertyBuffer
    }),
    result: "int"
});
const dtvProperties = koffi.struct({
    num: "uint32",
    props: "void *"
});
const dvbDiseqcMasterCmd = koffi.struct({
    msg: koffi.array("uint8", 6),
    msg_len: "uint8"
});
const dmxPesFilterParams = koffi.struct({
    pid: "uint16",
    input: "int",
    output: "int",
    pes_type: "int",
    flags: "uint32"
});
exports.sizes = {
    dtvProperty: koffi.sizeof(dtvProperty),
    dtvProperties: koffi.sizeof(dtvProperties),
    dvbDiseqcMasterCmd: koffi.sizeof(dvbDiseqcMasterCmd),
    dmxPesFilterParams: koffi.sizeof(dmxPesFilterParams)
};
const PROPERTY_U = koffi.offsetof(dtvProperty, "u");
const DISEQC_MSG_LEN = koffi.offsetof(dvbDiseqcMasterCmd, "msg_len");
const IOC_NONE = 0;
const IOC_WRITE = 1;
const IOC_READ = 2;
function ioc(dir, nr, size) {
    return ((dir << 30) | (size << 16) | (0x6F << 8) | nr) >>> 0;
}
exports.requests = {
    FE_SET_PROPERTY: ioc(IOC_WRITE, 82, exports.sizes.dtvProperties),
    FE_GET_PROPERTY: ioc(IOC_READ, 83, exports.sizes.dtvProperties),
    FE_DISEQC_SEND_MASTER_CMD: ioc(IOC_WRITE, 63, exports.sizes.dvbDiseqcMasterCmd),
    FE_DISEQC_SEND_BURST: ioc(IOC_NONE, 65, 0),
    FE_SET_TONE: ioc(IOC_NONE, 66, 0),
    FE_SET_VOLTAGE: ioc(IOC_NONE, 67, 0),
    DMX_SET_PES_FILTER: ioc(IOC_WRITE, 44, exports.sizes.dmxPesFilterParams),
    DMX_SET_BUFFER_SIZE: ioc(IOC_NONE, 45, 0)
};
const libc = koffi.load(null);
const ioctlPointer = libc.func("ioctl", "int", ["int", "unsigned long", "void *"]);
const ioctlValue = libc.func("ioctl", "int", ["int", "unsigned long", "unsigned long"]);
const pendingBuffers = new Set();
function getPendingIoctlCount() {
    return pendingBuffers.size;
}
function ioctl(fd, request, arg = 0, retained = []) {
    const buffers = Buffer.isBuffer(arg) ? [arg, ...retained] : retained;
    pendingBuffers.add(buffers);
    return new Promise((resolve, reject) => {
        const callback = (err, result) => {
            pendingBuffers.delete(buffers);
            if (err) {
                reject(err);
            }
            else if (result < 0) {
                reject(errnoException(koffi.errno(), "ioctl"));
            }
            else {
                resolve(result);
            }
        };
        try {
            if (Buffer.isBuffer(arg)) {
                ioctlPointer.async(fd, request, arg, callback);
            }
            else {
                ioctlValue.async(fd, request, arg, callback);
            }
        }
        catch (err) {
            pendingBuffers.delete(buffers);
            reject(err);
        }
    });
}
function errnoException(errno, syscall) {
    const code = errno > 0 ? util.getSystemErrorName(-errno) : "UNKNOWN";
    return Object.assign(new Error(`${syscall} ${code}`), { errno: -errno, code, syscall });
}
async function setProperties(fd, properties) {
    const props = Buffer.alloc(exports.sizes.dtvProperty * properties.length);
    properties.forEach(([cmd, data], i) => {
        const offset = exports.sizes.dtvProperty * i;
        koffi.encode(props, offset, "uint32", cmd);
        koffi.encode(props, offset + PROPERTY_U, "uint32", data);
    });
    await ioctl(fd, exports.requests.FE_SET_PROPERTY, encodeProperties(props, properties.length), [props]);
}
async function getProperty(fd, cmd) {
    const props = Buffer.alloc(exports.sizes.dtvProperty);
    koffi.encode(props, 0, "uint32", cmd);
    await ioctl(fd, exports.requests.FE_GET_PROPERTY, encodeProperties(props, 1), [props]);
    return props;
}
function encodeProperties(props, num) {
    const header = Buffer.alloc(exports.sizes.dtvProperties);
    koffi.encode(header, dtvProperties, { num, props });
    return header;
}
async function getDeliverySystem(fd) {
    const prop = await getProperty(fd, constants_1.DTV.DELIVERY_SYSTEM);
    return koffi.decode(prop, PROPERTY_U, "uint32");
}
async function setPesFilter(fd, params) {
    const buffer = Buffer.alloc(exports.sizes.dmxPesFilterParams);
    koffi.encode(buffer, dmxPesFilterParams, {
        pid: params.pid,
        input: params.input,
        output: params.output,
        pes_type: params.pesType,
        flags: params.flags
    });
    await ioctl(fd, exports.requests.DMX_SET_PES_FILTER, buffer);
}
async function setBufferSize(fd, size) {
    await ioctl(fd, exports.requests.DMX_SET_BUFFER_SIZE, size);
}
async function setVoltage(fd, voltage) {
    await ioctl(fd, exports.requests.FE_SET_VOLTAGE, voltage);
}
async function setTone(fd, tone) {
    await ioctl(fd, exports.requests.FE_SET_TONE, tone);
}
async function sendDiseqcBurst(fd, mini) {
    await ioctl(fd, exports.requests.FE_DISEQC_SEND_BURST, mini);
}
async function sendDiseqcCommand(fd, msg) {
    if (msg.length > DISEQC_MSG_LEN) {
        throw new Error(`DiSEqC command is too long (${msg.length} bytes)`);
    }
    const buffer = Buffer.alloc(exports.sizes.dvbDiseqcMasterCmd);
    buffer.set(msg);
    buffer[DISEQC_MSG_LEN] = msg.length;
    await ioctl(fd, exports.requests.FE_DISEQC_SEND_MASTER_CMD, buffer);
}
//# sourceMappingURL=linux-dvb.js.map