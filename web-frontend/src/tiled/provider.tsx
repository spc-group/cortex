import * as zarr from "zarrita";
import type { AxiosInstance } from "axios";
import axios from "axios";
import type { ReactElement } from "react";

import { TiledContext } from "./context";
import type { ZarrRoot } from "./types";

const trimLeadSlash = (value: string) => {
  return value.replace(/^\/+/, "");
};

const trimEndSlash = (value: string) => {
  return value.replace(/\/+$/, "");
};

const trimSlashes = (value: string) => {
  return trimLeadSlash(trimEndSlash(value));
};

// Parse a Tiled path and build client objects, etc
const parseUriPath = (
  uri: string | undefined,
  zarrRoot: ZarrRoot | undefined,
  axiosClient: AxiosInstance | undefined,
) => {
  const uri_ = uri != null ? uri : "http://localhost:8000";
  // Parse the URI
  let catalog;
  const httpUri = new URL(uri_);
  let pathRoot;
  [pathRoot, catalog] = httpUri.pathname.split("/api/v1");
  const catalogMatch = /^\/?metadata\/([^/?]+)\/?$/.exec(catalog);
  catalog = catalogMatch == null ? "" : trimSlashes(catalogMatch[1]);

  // Make sure there's a trailing slash
  pathRoot = trimEndSlash(pathRoot);
  httpUri.pathname = trimLeadSlash(`${pathRoot}/api/v1`);
  const wsUri = new URL(uri_);
  wsUri.protocol = httpUri.protocol === "http:" ? "ws" : "wss";
  wsUri.pathname = `${httpUri.pathname}/stream/single`;
  const zarrUri = new URL(uri_);
  zarrUri.pathname = `${pathRoot}/zarr/v3`;

  // Set up context for regular API queries
  return {
    baseUri: httpUri.href,
    path: catalog !== "" ? `/${catalog}` : "",
    zarrRoot:
      zarrRoot == null
        ? zarr.root(new zarr.FetchStore(zarrUri.href))
        : zarrRoot,
    restClient:
      axiosClient == null
        ? axios.create({ baseURL: httpUri.href })
        : axiosClient,
    websocketsUri: wsUri.href,
  };
};

/**
 * Set up the Tiledcontext with URI's for the various parts of the
 * Tiled server
 *
 * *uri* and, optionally *resultsUri* can either be simple server
 * addresses (e.g. `"http://locahost:8000"`, or if the catalog is not
 * at the root of the root of the tree they can be paths like
 * `"http://localhost:8000/api/v1/metadata/raw"`, wherein `"raw"` will
 * be used as a path prefix for all other queries.
 *
 * @param {string} uri - The base URI for the Tiled server.
 * @param {string} resultsUri - The base URI for the Tiled server.
 * @param {zarr.Group} zarrRoot - A zarr root to use for retrieving
 *   zarr arrays. Intended for testing against local Zarrays.
 */
export const TiledProvider = ({
  uri,
  resultsUri,
  children,
  zarrRoot,
  axiosClient,
}: {
  uri?: string;
  resultsUri?: string;
  children: ReactElement[] | ReactElement;
  zarrRoot?: ZarrRoot;
  axiosClient?: AxiosInstance;
}) => {
  // Mutliple wrapped contexts
  let element = children;
  const runsServer = parseUriPath(uri, zarrRoot, axiosClient);
  let tiledInfo;
  if (resultsUri != null) {
    tiledInfo = {
      runs: runsServer,
      results: parseUriPath(resultsUri, zarrRoot, axiosClient),
    };
  } else {
    tiledInfo = { runs: runsServer, results: runsServer };
  }
  element = <TiledContext value={tiledInfo}>{element}</TiledContext>;
  return element;
};
