import { Lnb } from "./DvbSat";
export interface DvbDirectOptions {
    readonly adapter: number;
    readonly frontend: number;
    readonly demux: number;
    readonly dvr: number;
    readonly channelsConfPath: string;
    readonly channelByFrequency: boolean;
    readonly lnb: Lnb | null;
    readonly satNumber: number;
    readonly diseqcWait: number;
    readonly freqBpf: number;
    readonly lna: number;
}
export declare function parseDvbv5ZapCommand(command: string, dvbDevicePath?: string): DvbDirectOptions | null;
