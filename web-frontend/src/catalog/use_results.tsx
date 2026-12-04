import { useContext } from "react";
import type { ReadyState } from "react-use-websocket";

import { useSearch, TiledContext } from "../tiled";
import type { ResultSet, Stream, ResultMetadata } from "./types";

/**
 * Get the analyzed results that correspond to the given stream.
 * @param stream { Stream } - The stream to retrieve results for.
 */
export const useResults = (
  stream: Stream | null,
): {
  results: { [key: string]: ResultSet };
  isLoading: boolean;
  readyState: ReadyState;
} => {
  const servers = useContext(TiledContext);
  const streamPath = [...(stream?.ancestors ?? []), stream?.key, ""].join("/");
  const { data, isLoading, readyState } = useSearch<ResultMetadata>(
    "",
    {
      filters: [{ type: "eq", value: streamPath, key: "source_path" }],
      sortField: null,
      pageLimit: 100,
      pageOffset: 0,
    },
    servers.results,
  );

  const resultEntries = (data ?? []).map((node) => {
    const result = {
      dataKeys: node.attributes.metadata.data_keys,
      ancestors: node.attributes.ancestors,
      structureFamily: node.attributes.structure_family,
      specs: node.attributes.specs,
      hints: node.attributes.metadata.hints,
      time: node.attributes.metadata.time,
      uid: node.attributes.metadata.uid,
      key: node.id,
    };
    return [node.id, result];
  });
  const results = Object.fromEntries(resultEntries);
  return { results, isLoading, readyState };
};
