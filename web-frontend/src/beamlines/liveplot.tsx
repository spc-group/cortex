import { useParams } from "react-router";
import { ExclamationTriangleIcon } from "@heroicons/react/24/solid";
import { useRef } from "react";
import { ErrorBoundary, getErrorMessage } from "react-error-boundary";

import { RunPlots } from "../catalog/run_plots";
import { MetadataTable } from "../catalog/metadata_table";
import { useLatestRun } from "./latest_run";
import { BeamlineHeader } from "./header";
import { MetadataTree } from "../catalog/metadata_tree";

export const LivePlot = () => {
  const { beamlineId } = useParams<"beamlineId">();
  const { run } = useLatestRun(beamlineId);
  const plots = run == null ? <></> : <RunPlots run={run} key={run.uid} />;
  const renderNumRef = useRef(0);
  renderNumRef.current += 1;
  return (
    <>
      <BeamlineHeader title={beamlineId ?? "No beamline"} />
      <div className="m-3">
        <MetadataTable
          metadata={run?.metadata ?? { start: { time: 0, uid: "<None>" } }}
        />
        {run == null ? (
          <></>
        ) : (
          <MetadataTree runMetadata={run.metadata} key="root" />
        )}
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
          {plots}
        </ErrorBoundary>
      </div>
    </>
  );
};
