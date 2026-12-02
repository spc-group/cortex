import { createContext } from "react";
import type { ServerInfo } from "./types";

const DEFAULT_SERVER: ServerInfo = {
  baseUri: "http://localhost:0",
  path: "",
  // zarrRoot: null,
  websocketsUri: "ws://localhost:0/api/v1/stream/single",
};

export type Servers = { runs: ServerInfo; results: ServerInfo };

export const TiledContext = createContext<Servers>({
  runs: DEFAULT_SERVER,
  results: DEFAULT_SERVER,
});
