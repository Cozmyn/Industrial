import type {Frame} from '@bakery/shared';
export interface SourceAdapter {readonly name:string;start(ingest:(frame:Frame)=>Promise<void>):Promise<void>;stop():Promise<void>;}
export type IndustrialProtocol='opc-ua'|'mqtt'|'modbus';
export interface IndustrialAdapterConfig {protocol:IndustrialProtocol;endpoint:string;cameraId:'P1'|'P2'|'P3';mapping:Record<string,string>}
// Future drivers must map calibrated measurements into Frame and validate before ingestion.
