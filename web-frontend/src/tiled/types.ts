import type { AxiosInstance } from "axios";
import type { ROI } from "../plots";
import type {
  Location as ZarrLocation,
  Readable as ZarrReadable,
  Array as ZarrArray,
  DataType as ZarrDataType,
  BigintDataType,
} from "zarrita";

// Type and interface declarations for the Tiled API client
export interface Spec {
  name: string;
  version: string;
}

// The type of data return from /api/v1/metadata and /api/v1/search
export interface NodeMetadata<M = object, S = object> {
  id: string;
  attributes: {
    ancestors: string[];
    structure_family: string;
    specs: Spec[];
    metadata: M;
    structure: S;
  };
  links: {
    self: string;
    search: string;
    full: string;
  };
  meta: { [key: string]: unknown };
}

export interface WebSocketMessage {
  sequence: number;
  timestamp: string;
  type: string;
}

// A Message sent with details of a new or updated Container
// Remove the default generic type after refactoring all the client code
export interface WebSocketContainer<M = object> extends WebSocketMessage {
  key: string;
  metadata: M;
  specs: Spec[];
  structure_family?: string;
}

export interface WebSocketArray extends WebSocketMessage {
  data_source: {
    id: number;
    structure_family: string;
    structure: ArrayStructure;
  };
  mimetype: string;
  management: string;
}

export interface DataType {
  endianness: string;
  kind: string;
  itemsize: number;
  dt_units: string | null;
}

export interface ArrayStructure {
  data_type: DataType;
  chunks: number[][];
  shape: number[];
  dims: null;
  resizable: boolean;
}

export interface Query {
  type: string;
  value: string | number | boolean | string[];
  key?: string;
  operator?: string;
  case_sensitive?: boolean;
}

export type TypedArray =
  | Int8Array
  | Uint8Array
  // | Uint8ClampedArray
  | Int16Array
  | Uint16Array
  | Int32Array
  | Uint32Array
  | Float16Array
  | Float32Array
  | Float64Array
  | BigInt64Array
  | BigUint64Array;

export interface TypedArrayConstructor {
  new (buffer: ArrayBuffer): TypedArray;
}

export interface Stats {
  sum: (number | null)[];
  max: (number | null)[];
  min: (number | null)[];
  shape: number[];
  roi: ROI;
}

export interface StatsResult {
  stats: Stats[];
  isLoading: boolean;
  readyState: ReadyState;
}

// export type ZarrRoot = ZarrLocation<Map<string, TypedArray> | FetchStore>;
export type ZarrRoot = ZarrLocation<ZarrReadable>;
export type ZArray = ZarrArray<ZarrDataType | BigintDataType>;

export interface ServerInfo {
  baseUri: string;
  path: string;
  websocketsUri: string;
  zarrRoot?: ZarrRoot;
  restClient?: AxiosInstance;
}
