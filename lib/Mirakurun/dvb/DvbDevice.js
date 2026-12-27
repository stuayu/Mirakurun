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
const fs = __importStar(require("fs"));
const util = __importStar(require("util"));
const eventemitter3_1 = require("eventemitter3");
const log = __importStar(require("../log"));
const linuxDvb = __importStar(require("./linux-dvb"));
const DvbSat_1 = require("./DvbSat");
const constants_1 = require("./constants");
const open = util.promisify(fs.open);
const close = util.promisify(fs.close);
const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));
const DVR_BUFFER_SIZE = 188 * 4096 * 8;
const READ_SIZE = 188 * 1024;
const READ_INTERVAL = 10;
const ISDBT_AUTO_LAYER = (fec, modulation, segmentCount, timeInterleaving) => [
    [fec, constants_1.FEC_AUTO],
    [modulation, constants_1.QAM_AUTO],
    [segmentCount, 0xFFFFFFFF],
    [timeInterleaving, constants_1.INTERLEAVING_AUTO]
];
const TUNING_PROPERTIES = new Map([
    [constants_1.SYS.ISDBT, [
            [constants_1.DTV.FREQUENCY, 0xFFFFFFFF],
            [constants_1.DTV.BANDWIDTH_HZ, 0],
            [constants_1.DTV.INVERSION, constants_1.INVERSION_AUTO],
            [constants_1.DTV.GUARD_INTERVAL, constants_1.GUARD_INTERVAL_AUTO],
            [constants_1.DTV.TRANSMISSION_MODE, constants_1.TRANSMISSION_MODE_AUTO],
            [constants_1.DTV.ISDBT_LAYER_ENABLED, 7],
            [constants_1.DTV.ISDBT_PARTIAL_RECEPTION, 0],
            [constants_1.DTV.ISDBT_SOUND_BROADCASTING, 0],
            [constants_1.DTV.ISDBT_SB_SUBCHANNEL_ID, 0],
            [constants_1.DTV.ISDBT_SB_SEGMENT_IDX, 0],
            [constants_1.DTV.ISDBT_SB_SEGMENT_COUNT, 0],
            ...ISDBT_AUTO_LAYER(constants_1.DTV.ISDBT_LAYERA_FEC, constants_1.DTV.ISDBT_LAYERA_MODULATION, constants_1.DTV.ISDBT_LAYERA_SEGMENT_COUNT, constants_1.DTV.ISDBT_LAYERA_TIME_INTERLEAVING),
            ...ISDBT_AUTO_LAYER(constants_1.DTV.ISDBT_LAYERB_FEC, constants_1.DTV.ISDBT_LAYERB_MODULATION, constants_1.DTV.ISDBT_LAYERB_SEGMENT_COUNT, constants_1.DTV.ISDBT_LAYERB_TIME_INTERLEAVING),
            ...ISDBT_AUTO_LAYER(constants_1.DTV.ISDBT_LAYERC_FEC, constants_1.DTV.ISDBT_LAYERC_MODULATION, constants_1.DTV.ISDBT_LAYERC_SEGMENT_COUNT, constants_1.DTV.ISDBT_LAYERC_TIME_INTERLEAVING)
        ]],
    [constants_1.SYS.ISDBS, [
            [constants_1.DTV.FREQUENCY, 0xFFFFFFFF],
            [constants_1.DTV.STREAM_ID, 0]
        ]]
]);
class DvbDevice extends eventemitter3_1.EventEmitter {
    _options;
    _frontendFd = null;
    _demuxFd = null;
    _dvrFd = null;
    _deliverySystem = null;
    _readBuffer = null;
    _readTimer = null;
    _readDone = null;
    _queue = Promise.resolve();
    constructor(_options) {
        super();
        this._options = _options;
    }
    get path() {
        return `/dev/dvb/adapter${this._options.adapter}`;
    }
    get isOpen() {
        return this._frontendFd !== null;
    }
    get isStreaming() {
        return this._dvrFd !== null;
    }
    start(params) {
        return this._serial(async () => {
            if (this._frontendFd === null) {
                this._frontendFd = await this._openFrontend();
            }
            await this._stopStream();
            await this._tune(params);
            await this._startStream();
        });
    }
    stopStream() {
        return this._serial(() => this._stopStream());
    }
    close() {
        return this._serial(async () => {
            await this._stopStream();
            if (this._frontendFd !== null) {
                const fd = this._frontendFd;
                this._frontendFd = null;
                if (this._isSatellite()) {
                    await linuxDvb.setVoltage(fd, constants_1.SEC_VOLTAGE.OFF).catch(err => {
                        log.debug("DvbDevice: %s failed to turn off LNB power (%s)", this.path, err.code);
                    });
                }
                this._deliverySystem = null;
                await close(fd);
            }
        });
    }
    async _openFrontend() {
        const fd = await open(`${this.path}/frontend${this._options.frontend || 0}`, fs.constants.O_RDWR | fs.constants.O_NONBLOCK);
        this._deliverySystem = await linuxDvb.getDeliverySystem(fd).catch(() => null);
        return fd;
    }
    _isSatellite(deliverySystem = this._deliverySystem) {
        return constants_1.SATELLITE_SYSTEMS.includes(deliverySystem);
    }
    async _tune(params) {
        const fd = this._getFrontendFd();
        const { deliverySystem } = params;
        const tuningProperties = TUNING_PROPERTIES.get(deliverySystem);
        if (!tuningProperties) {
            throw new Error(`delivery system ${deliverySystem} is not supported`);
        }
        if (deliverySystem !== this._deliverySystem) {
            if (this._isSatellite() && this._isSatellite(deliverySystem) === false) {
                await linuxDvb.setVoltage(fd, constants_1.SEC_VOLTAGE.OFF).catch(err => {
                    log.debug("DvbDevice: %s failed to turn off LNB power (%s)", this.path, err.code);
                });
            }
            await linuxDvb.setProperties(fd, [[constants_1.DTV.DELIVERY_SYSTEM, deliverySystem]]);
            this._deliverySystem = deliverySystem;
        }
        const lna = this._options.lna ?? constants_1.LNA_AUTO;
        if (lna !== constants_1.LNA_AUTO) {
            await linuxDvb.setProperties(fd, [[constants_1.DTV.LNA, lna]]).catch(err => {
                log.warn("DvbDevice: %s failed to set LNA (%s)", this.path, err.code);
            });
        }
        const values = new Map(params.properties);
        if (this._isSatellite(deliverySystem)) {
            const frequency = values.get(constants_1.DTV.FREQUENCY) ?? 0;
            const satNumber = this._options.satNumber ?? -1;
            const tuning = (0, DvbSat_1.getSatTuning)(deliverySystem, frequency, params.polarization ?? DvbSat_1.POLARIZATION.OFF, {
                lnb: this._options.lnb ?? params.lnb ?? null,
                satNumber: satNumber >= 0 ? satNumber : params.satNumber ?? -1,
                diseqcWait: this._options.diseqcWait ?? 0,
                freqBpf: this._options.freqBpf ?? 0
            });
            if (tuning !== null) {
                if (tuning.sec !== null) {
                    await this._sendSecCommands(fd, tuning.sec).catch(err => {
                        log.debug("DvbDevice: %s failed to control LNB (%s)", this.path, err.code || err.message);
                    });
                }
                values.set(constants_1.DTV.FREQUENCY, tuning.frequency);
            }
        }
        await linuxDvb.setProperties(fd, [
            ...tuningProperties.map(([cmd, value]) => [cmd, values.get(cmd) ?? value]),
            [constants_1.DTV.DELIVERY_SYSTEM, deliverySystem],
            [constants_1.DTV.TUNE, 0]
        ]);
    }
    async _sendSecCommands(fd, sec) {
        await linuxDvb.setVoltage(fd, sec.voltage);
        await linuxDvb.setTone(fd, constants_1.SEC_TONE.OFF);
        if (sec.diseqc !== null) {
            await sleep(15);
            await linuxDvb.sendDiseqcCommand(fd, sec.diseqc.command);
            await sleep(15 + sec.diseqc.wait);
            if (sec.diseqc.burst !== null) {
                await linuxDvb.sendDiseqcBurst(fd, sec.diseqc.burst);
            }
            await sleep(15);
        }
        await linuxDvb.setTone(fd, sec.tone ? constants_1.SEC_TONE.ON : constants_1.SEC_TONE.OFF);
    }
    async _startStream() {
        this._getFrontendFd();
        if (this._dvrFd !== null) {
            return;
        }
        const dvrFd = await open(`${this.path}/dvr${this._options.dvr || 0}`, fs.constants.O_RDONLY | fs.constants.O_NONBLOCK);
        let demuxFd = null;
        try {
            await linuxDvb.setBufferSize(dvrFd, DVR_BUFFER_SIZE).catch(err => {
                log.warn("DvbDevice: %s failed to set dvr buffer size (%s)", this.path, err.code);
            });
            demuxFd = await open(`${this.path}/demux${this._options.demux || 0}`, fs.constants.O_RDWR);
            await linuxDvb.setPesFilter(demuxFd, {
                pid: constants_1.PID_ALL,
                input: constants_1.DMX_IN_FRONTEND,
                output: constants_1.DMX_OUT_TS_TAP,
                pesType: constants_1.DMX_PES_OTHER,
                flags: constants_1.DMX_IMMEDIATE_START
            });
        }
        catch (err) {
            await close(dvrFd);
            if (demuxFd !== null) {
                await close(demuxFd);
            }
            throw err;
        }
        this._demuxFd = demuxFd;
        this._startReading(dvrFd);
    }
    async _stopStream() {
        if (this._dvrFd === null) {
            return;
        }
        await this._stopReading();
        const demuxFd = this._demuxFd;
        this._demuxFd = null;
        await close(demuxFd);
    }
    _startReading(fd) {
        this._dvrFd = fd;
        if (this._readBuffer === null) {
            this._readBuffer = Buffer.allocUnsafeSlow(READ_SIZE);
        }
        this._read();
    }
    async _stopReading() {
        const fd = this._dvrFd;
        this._dvrFd = null;
        clearTimeout(this._readTimer);
        this._readTimer = null;
        if (this._readDone !== null) {
            await this._readDone;
        }
        await close(fd);
    }
    _read() {
        this._readTimer = null;
        const fd = this._dvrFd;
        if (fd === null) {
            return;
        }
        this._readDone = new Promise(resolve => {
            fs.read(fd, this._readBuffer, 0, READ_SIZE, null, (err, bytesRead) => {
                this._readDone = null;
                resolve();
                if (this._dvrFd !== fd) {
                    return;
                }
                if (err) {
                    const code = err.code;
                    if (code === "EAGAIN") {
                        this._readTimer = setTimeout(() => this._read(), READ_INTERVAL);
                    }
                    else if (code === "EOVERFLOW") {
                        this.emit("overflow");
                        this._read();
                    }
                    else {
                        this.emit("error", err);
                    }
                    return;
                }
                if (bytesRead > 0) {
                    this.emit("data", Buffer.copyBytesFrom(this._readBuffer, 0, bytesRead));
                }
                if (bytesRead === READ_SIZE) {
                    this._read();
                }
                else {
                    this._readTimer = setTimeout(() => this._read(), READ_INTERVAL);
                }
            });
        });
    }
    _getFrontendFd() {
        if (this._frontendFd === null) {
            throw new Error(`${this.path} is not open`);
        }
        return this._frontendFd;
    }
    _serial(fn) {
        const result = this._queue.then(fn);
        this._queue = result.catch(() => { });
        return result;
    }
}
exports.default = DvbDevice;
//# sourceMappingURL=DvbDevice.js.map