import { EventEmitter } from "eventemitter3";
import { DvbChannelParams } from "./DvbChannelConf";
import { Lnb } from "./DvbSat";
export interface DvbDeviceOptions {
    readonly adapter: number;
    readonly frontend?: number;
    readonly demux?: number;
    readonly dvr?: number;
    readonly lnb?: Lnb | null;
    readonly satNumber?: number;
    readonly diseqcWait?: number;
    readonly freqBpf?: number;
    readonly lna?: number;
}
export default class DvbDevice extends EventEmitter {
    private _options;
    private _frontendFd;
    private _demuxFd;
    private _dvrFd;
    private _deliverySystem;
    private _readBuffer;
    private _readTimer;
    private _readDone;
    private _queue;
    constructor(_options: DvbDeviceOptions);
    get path(): string;
    get isOpen(): boolean;
    get isStreaming(): boolean;
    start(params: DvbChannelParams): Promise<void>;
    stopStream(): Promise<void>;
    close(): Promise<void>;
    private _openFrontend;
    private _isSatellite;
    private _tune;
    private _sendSecCommands;
    private _startStream;
    private _stopStream;
    private _startReading;
    private _stopReading;
    private _read;
    private _getFrontendFd;
    private _serial;
}
