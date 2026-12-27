export declare const sizes: {
    dtvProperty: number;
    dtvProperties: number;
    dvbDiseqcMasterCmd: number;
    dmxPesFilterParams: number;
};
export declare const requests: {
    FE_SET_PROPERTY: number;
    FE_GET_PROPERTY: number;
    FE_DISEQC_SEND_MASTER_CMD: number;
    FE_DISEQC_SEND_BURST: number;
    FE_SET_TONE: number;
    FE_SET_VOLTAGE: number;
    DMX_SET_PES_FILTER: number;
    DMX_SET_BUFFER_SIZE: number;
};
export declare function getPendingIoctlCount(): number;
export declare function ioctl(fd: number, request: number, arg?: Buffer | number, retained?: readonly Buffer[]): Promise<number>;
export declare function setProperties(fd: number, properties: readonly (readonly [number, number])[]): Promise<void>;
export declare function getDeliverySystem(fd: number): Promise<number>;
export declare function setPesFilter(fd: number, params: {
    pid: number;
    input: number;
    output: number;
    pesType: number;
    flags: number;
}): Promise<void>;
export declare function setBufferSize(fd: number, size: number): Promise<void>;
export declare function setVoltage(fd: number, voltage: number): Promise<void>;
export declare function setTone(fd: number, tone: number): Promise<void>;
export declare function sendDiseqcBurst(fd: number, mini: number): Promise<void>;
export declare function sendDiseqcCommand(fd: number, msg: readonly number[]): Promise<void>;
