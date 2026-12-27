"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MAX_DTV_STATS = exports.PID_ALL = exports.DMX_IMMEDIATE_START = exports.DMX_PES_OTHER = exports.DMX_OUT_TS_TAP = exports.DMX_IN_FRONTEND = exports.LNA_AUTO = exports.SEC_MINI = exports.SEC_TONE = exports.SEC_VOLTAGE = exports.SATELLITE_SYSTEMS = exports.SYS = exports.INTERLEAVING_AUTO = exports.TRANSMISSION_MODE_AUTO = exports.GUARD_INTERVAL_AUTO = exports.QAM_AUTO = exports.FEC_AUTO = exports.INVERSION_AUTO = exports.DTV = void 0;
exports.DTV = {
    TUNE: 1,
    FREQUENCY: 3,
    BANDWIDTH_HZ: 5,
    INVERSION: 6,
    SYMBOL_RATE: 8,
    DELIVERY_SYSTEM: 17,
    ISDBT_PARTIAL_RECEPTION: 18,
    ISDBT_SOUND_BROADCASTING: 19,
    ISDBT_SB_SUBCHANNEL_ID: 20,
    ISDBT_SB_SEGMENT_IDX: 21,
    ISDBT_SB_SEGMENT_COUNT: 22,
    ISDBT_LAYERA_FEC: 23,
    ISDBT_LAYERA_MODULATION: 24,
    ISDBT_LAYERA_SEGMENT_COUNT: 25,
    ISDBT_LAYERA_TIME_INTERLEAVING: 26,
    ISDBT_LAYERB_FEC: 27,
    ISDBT_LAYERB_MODULATION: 28,
    ISDBT_LAYERB_SEGMENT_COUNT: 29,
    ISDBT_LAYERB_TIME_INTERLEAVING: 30,
    ISDBT_LAYERC_FEC: 31,
    ISDBT_LAYERC_MODULATION: 32,
    ISDBT_LAYERC_SEGMENT_COUNT: 33,
    ISDBT_LAYERC_TIME_INTERLEAVING: 34,
    GUARD_INTERVAL: 38,
    TRANSMISSION_MODE: 39,
    ISDBT_LAYER_ENABLED: 41,
    STREAM_ID: 42,
    LNA: 61
};
exports.INVERSION_AUTO = 2;
exports.FEC_AUTO = 9;
exports.QAM_AUTO = 6;
exports.GUARD_INTERVAL_AUTO = 4;
exports.TRANSMISSION_MODE_AUTO = 2;
exports.INTERLEAVING_AUTO = 1;
exports.SYS = {
    DVBS: 5,
    DVBS2: 6,
    ISDBT: 8,
    ISDBS: 9,
    TURBO: 17
};
exports.SATELLITE_SYSTEMS = [exports.SYS.DVBS, exports.SYS.DVBS2, exports.SYS.TURBO, exports.SYS.ISDBS];
exports.SEC_VOLTAGE = {
    V13: 0,
    V18: 1,
    OFF: 2
};
exports.SEC_TONE = {
    ON: 0,
    OFF: 1
};
exports.SEC_MINI = {
    A: 0,
    B: 1
};
exports.LNA_AUTO = 0xFFFFFFFF;
exports.DMX_IN_FRONTEND = 0;
exports.DMX_OUT_TS_TAP = 2;
exports.DMX_PES_OTHER = 20;
exports.DMX_IMMEDIATE_START = 4;
exports.PID_ALL = 0x2000;
exports.MAX_DTV_STATS = 4;
//# sourceMappingURL=constants.js.map