import { Lnb } from "./DvbSat";
export interface DvbChannelParams {
    readonly deliverySystem: number;
    readonly properties: readonly (readonly [number, number])[];
    readonly lnb?: Lnb;
    readonly polarization?: number;
    readonly satNumber?: number;
}
interface DvbChannelEntry {
    readonly name: string | null;
    readonly vchannel: string | null;
    readonly params: DvbChannelParams;
}
export declare class DvbChannels {
    private readonly _entries;
    constructor(_entries: readonly DvbChannelEntry[]);
    get(name: string): DvbChannelParams | undefined;
    find(channel: string, byFrequency: boolean): DvbChannelParams | undefined;
}
export declare function parseDvbv5ChannelsConf(text: string): DvbChannels;
export declare function loadChannelsConf(confPath: string): DvbChannels;
export declare function readChannelsConf(confPath: string): Promise<DvbChannels>;
export declare function findChannelParams(channels: DvbChannels, channel: string, confPath: string, byFrequency?: boolean): DvbChannelParams;
export {};
