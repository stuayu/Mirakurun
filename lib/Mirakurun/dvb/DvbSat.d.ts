export declare const POLARIZATION: {
    readonly OFF: 0;
    readonly H: 1;
    readonly V: 2;
    readonly L: 3;
    readonly R: 4;
};
export declare const POLARIZATION_NAMES: {
    readonly [name: string]: number;
};
interface LnbFreqRange {
    readonly low: number;
    readonly high: number;
    readonly lo: number;
    readonly rangeswitch: number;
    readonly pol: number;
}
export interface Lnb {
    readonly alias: string;
    readonly freqRanges: readonly LnbFreqRange[];
}
export declare function findLnb(alias: string): Lnb | null;
export interface SatOptions {
    readonly lnb: Lnb | null;
    readonly satNumber: number;
    readonly diseqcWait: number;
    readonly freqBpf: number;
}
export interface SecCommands {
    readonly voltage: number;
    readonly tone: boolean;
    readonly diseqc: {
        readonly command: readonly number[];
        readonly burst: number | null;
        readonly wait: number;
    } | null;
}
export interface SatTuning {
    readonly frequency: number;
    readonly sec: SecCommands | null;
}
export declare function getSatTuning(deliverySystem: number, frequency: number, polarization: number, options: SatOptions): SatTuning | null;
export {};
