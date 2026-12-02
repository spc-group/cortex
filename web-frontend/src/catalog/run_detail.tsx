import { useParams } from "react-router";
import { useContext } from "react";
import { ExclamationTriangleIcon } from "@heroicons/react/24/solid";
import { ErrorBoundary, getErrorMessage } from "react-error-boundary";

import { RunPlots } from "./run_plots";
import { useMetadata, TiledContext } from "../tiled";
import type { Run, RunMetadata } from "./types";
import { MetadataTable } from "./metadata_table";
import { MetadataTree } from "./metadata_tree";

interface RunParams {
  uid: string;
}

export function RunDetail() {
  const { uid } = useParams<"uid">() as RunParams;
  const servers = useContext(TiledContext);
  const { metadata } = useMetadata<RunMetadata>(
    `${servers.runs.path}${uid}`,
    servers.runs,
  );
  let run: Run | null = null;
  if (metadata != null) {
    run = {
      metadata: metadata.attributes.metadata,
      uid: metadata.attributes.metadata.start.uid,
      path: [...metadata.attributes.ancestors, uid].join("/"),
      structure_family: metadata.attributes.structure_family,
      specs: metadata.attributes.specs,
      structure: metadata.attributes.structure,
    };
  }
  if (run == null) {
    return (
      <div role="alert" className="alert alert-error">
        <span>
          <ExclamationTriangleIcon className="size-4 inline" />
          The uid <pre>{uid}</pre> is not available or not recognized.
        </span>
      </div>
    );
  } else {
    return (
      <>
        <MetadataTable metadata={run?.metadata ?? {}} />
        <MetadataTree runMetadata={run.metadata} key="root" />
        <ErrorBoundary
          fallbackRender={({ error }) => (
            <div role="alert" className="alert alert-error alert-soft">
              <span>
                <ExclamationTriangleIcon className="size-4 inline" />
                Error! Something went wrong viewing the data for this run.
                <pre>{getErrorMessage(error)}</pre>
              </span>
            </div>
          )}
        >
          <RunPlots run={run} />
        </ErrorBoundary>
      </>
    );
  }
}
