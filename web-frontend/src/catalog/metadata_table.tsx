import { Link } from "react-router";

import type { RunMetadata } from "../catalog";
import { ExitStatus } from "./exit_status";

export const MetadataTable = ({ metadata }: { metadata: RunMetadata }) => {
  const startTime =
    metadata?.start?.time != null
      ? new Date(metadata.start.time * 1000).toLocaleString()
      : "";
  return (
    <table className="table table-sm">
      <tbody>
        <tr>
          <th className="max-w-10">UID</th>
          <td>
            <div className="flex-1">
              <Link to={`/catalog/${metadata.start?.uid}`}>
                <span className="link">{metadata?.start?.uid ?? ""}</span>
              </Link>
            </div>
          </td>
        </tr>
        <tr>
          <th className="max-w-10">Sample</th>
          <td>{metadata.start?.sample_name}</td>
        </tr>
        <tr>
          <th className="max-w-10">Scan</th>
          <td>{metadata.start?.scan_name}</td>
        </tr>
        <tr>
          <th className="max-w-10">Beamline</th>
          <td>{metadata.start?.beamline_id}</td>
        </tr>
        <tr>
          <th className="max-w-10">
            <div className="w-20 flex">Exit status:</div>
          </th>
          <td>
            <div className="flex-1">
              <ExitStatus status={metadata?.stop?.exit_status ?? ""} />
            </div>
          </td>
        </tr>
        <tr>
          <th className="max-w-10">
            <div className="w-20 flex">Start:</div>
          </th>
          <td>
            <div className="flex-1">{startTime}</div>
          </td>
        </tr>
        <tr>
          <th className="max-w-10">Plan</th>
          <td>{metadata.start?.plan_name}</td>
        </tr>
        {metadata.start?.plan_name === "xafs_scan" ? (
          <tr>
            <th className="max-w-10">
              E<sub>0</sub>
            </th>
            <td>
              <>{metadata.start?.E0 ?? ""}</>&#8239;eV
              {metadata.start?.edge ? (
                <>&ensp;({metadata.start?.edge})</>
              ) : (
                <></>
              )}
            </td>
          </tr>
        ) : (
          <></>
        )}
      </tbody>
    </table>
  );
};
