import { tableFromIPC } from "apache-arrow";
import type { AxiosInstance } from "axios";
import qs from "qs";

import type { Stream } from "../catalog/types";
import type { Spec as BlueskySpec } from "./types";

/** Retrieve the info about API accepted formats, etc.
 *
 * @param { ServerInfo } server - The Tiled server information from a
 * TiledProvider.
 */
export const getApiInfo = async ({
  restClient: client,
}: {
  restClient?: AxiosInstance;
}) => {
  if (client != null) {
    const response = await client.get("");
    return response.data;
  }
  return null;
};

export const getTableData = async (
  path: string,
  { restClient: client }: { restClient?: AxiosInstance },
  columns?: string[],
  partition?: number,
) => {
  const endpoint = partition == null ? "/table/full" : "/table/partition";

  const queryParams: { column?: string[]; partition?: number; format: string } =
    {
      format: "application/vnd.apache.arrow.file",
      // format: "application/json",
    };
  if (columns != null) {
    queryParams.column = columns.filter((col) => col !== "---");
  }
  if (partition != null) {
    queryParams.partition = partition;
  }
  const uri = `${endpoint}/${path}/internal`;
  if (client != null) {
    const response = await client.get(uri, {
      params: queryParams,
      paramsSerializer: (params) => {
        return qs.stringify(params, { indices: false });
      },
      responseType: "arraybuffer",
    });
    // Convert the raw data from a byte stream to a apache arrow table
    const table = tableFromIPC(new Uint8Array(response.data));
    return table;
  }
  return null;
};

type APIDatum = {
  id: string;
  attributes: {
    metadata: { [key: string]: object | string | number };
    ancestors: string[];
    structure_family: string;
    specs: BlueskySpec[];
  };
};

export const getStreams = async (
  path: string,
  { restClient: client }: { restClient?: AxiosInstance },
): Promise<{ [key: string]: Stream }> => {
  if (client == null) {
    return {};
  }
  const { data } = await client.get<{ data: APIDatum[] }>(`search/${path}`);
  // Check if we are reading a legacy run with the old "streams" namespace
  let streamData = data.data;
  const streamNames = streamData.map((child: APIDatum) => child.id);
  const hasStreamsNamespace = JSON.stringify(streamNames) === '["streams"]';
  if (hasStreamsNamespace) {
    const { data } = await client.get(`search/${path}/streams`);
    streamData = data.data;
  }
  // Convert to the internal Stream interface
  const streamEntries = streamData.map((datum: APIDatum) => {
    const attrs = datum.attributes;

    const key = datum.id;
    return [
      key,
      {
        key: key,
        ancestors: attrs.ancestors,
        structure_family: attrs.structure_family,
        specs: attrs.specs,
        data_keys: attrs.metadata.data_keys,
        configuration: attrs.metadata.configuration,
        hints: attrs.metadata.hints,
        time: attrs.metadata.time,
        uid: attrs.metadata.uid,
      },
    ];
  });
  const streams = Object.fromEntries(streamEntries);
  return streams;
};
