import { LinkIcon } from "@heroicons/react/24/solid";
import { useState, useEffect, useRef, useCallback } from "react";
import { InlineMath } from "react-katex";
import { isEqual } from "lodash";

import type { ROI } from "../plots";
import type { Run, LineInfo, DataSource, DataKey } from "./types";
import { Operation } from "./types";
import { signalSources } from "./signal";
import { useStreams } from "../tiled";
import { useLastChoice } from "../plots";
import { useResults } from "./use_results";

type Axis = "x" | "s" | "r";

/** Utility to determine if two sets are equal to one another.
 *
 * Checks that set *a* contains the same items as set *b*. Tests by
 * identity, not deep equality checking,
 */
const setsAreEqual = (a: Set<string>, b: Set<string>) => {
  return a.size === b.size && [...a].every((x) => b.has(x));
};

/**
 * A component that lets the user pick a signal name from a list.
 *
 * The choice will also be saved to local storage and recalled on
 * subsequent renders if available in *signalNames*.
 *
 * @param signalNames - The names of the signals from which one can pick.
 * @param setSignal - A callback that handles changes to the selected
 * signal.
 * @param localKey - A unique key for saving to local storage.
 * @param disabled - If true, widgets will not be editable.
 */
export const SignalPicker = ({
  signalNames,
  setSignal,
  localKey,
  disabled,
}: {
  signalNames: Set<string>;
  setSignal: (signal: string | null) => void;
  localKey: string;
  disabled?: boolean;
}) => {
  const firstSignal = [...signalNames]?.[0] ?? "";
  const [savedSignal, setSavedSignal] = useLastChoice<string>(
    firstSignal,
    [...signalNames],
    `${localKey}-signal`,
  );
  const activeSignal = savedSignal ? savedSignal : firstSignal;
  const parentKey = localKey.split("-").slice(0, -1).join("-");
  useEffect(() => {
    // On first render we want to set the default signal
    let newSignal: string;
    if (activeSignal) {
      newSignal = activeSignal;
    } else if (firstSignal) {
      // We don't have a valid last choice, so just use the first
      // signal for now
      newSignal = firstSignal;
    } else {
      return;
    }
    const isValidSignal = signalNames.has(newSignal);
    if (isValidSignal) {
      setSignal(newSignal);
    } else if (firstSignal) {
      setSignal(firstSignal);
    } else {
      setSignal(null);
    }
  }, [activeSignal, signalNames, setSignal, firstSignal]);

  const changeSignal = (sig: string) => {
    setSavedSignal(sig);
  };

  return (
    <select
      className="select join-item"
      data-testid="select-signal"
      disabled={disabled}
      value={activeSignal}
      onChange={(e) => changeSignal(e.currentTarget.value)}
    >
      {[...signalNames].sort().map((name, idx) => {
        return <option key={`${parentKey}-signal${idx}`}>{name}</option>;
      })}
    </select>
  );
};

/**
 * Component for picking a stream and signal that correspond to a data source.
 *
 * If *dimensions* is not provided, the stream's hints will be used.
 *
 * If *streamName* is not null, then that stream will be used and cannot
 * be changed. Useful if the app also wants to allow setting a global
 * stream for multiple sources.
 *
 * Choices will be saved to local storage and recalled on future renders
 * if possible.
 *
 * @param run - The bluesky run from which the stream/signal can be picked.
 * @param localKey - A unique key to use when saving choices to local storage.
 * @param dimensions - Run-level hints used for determining indepdenent hints.
 * @param useHints - If true, only hinted signals will be available.
 * @param axis - The name of the axis, used for setting new sources if widgets are changed.
 * @param setSource - A callback that lets the parent component respond
 * to changes in the selected stream/signal.
 * @param streamName - The name of the stream to use. If not null,
 * changing streams will not be allowed from inside the component.
 * @param disabled - If true, widgets will not be changable.
 * @param rois - Mapping of ROI names and ROIs for array data
 * sources. Will produce additional signal names to choose a specific ROI
 * for the array.
 */
const SourcePicker = ({
  run,
  localKey,
  dimensions,
  useHints,
  axis,
  setSource,
  disabled,
  streamName,
  rois,
}: {
  run: Run;
  localKey: string;
  dimensions?: [string[], string][];
  useHints: boolean;
  axis: Axis;
  setSource: (axis: Axis, source: DataSource | null) => void;
  disabled?: boolean;
  streamName: string | null;
  rois: { [key: string]: ROI[] };
}) => {
  const signalNames = useRef<Set<string>>(new Set());
  const { streams } = useStreams(run.path);
  const streamNames = Object.keys(streams);
  const [activeStream, setActiveStream] = useLastChoice<string>(
    "",
    streamNames,
    `${localKey}-stream`,
  );
  let _streamName;
  if (streamName == null) {
    _streamName = activeStream === "" ? (streamNames?.[0] ?? "") : activeStream;
  } else {
    _streamName = streamName;
  }
  let newSources, newHints: Set<string>;
  const hints = useRef<Set<string>>(new Set());
  const sources = useRef<{ [key: string]: DataSource }>({});
  const stream = streams?.[_streamName] ?? null;
  const { results } = useResults(stream);
  const resultEntries = Object.values(results)
    .filter((result) => result != null)
    .map((result) => Object.entries(result.dataKeys));
  const resultDataKeys: { [k: string]: DataKey } = Object.fromEntries(
    resultEntries.flat(),
  );
  // const {dataKeys: resultsDataKeys} = useResults(stream);
  if (_streamName === "") {
    newSources = {};
    newHints = new Set();
  } else {
    // *dimensions* indicates we have scanning hints (e.g. x-axis),
    // *otherwise use stream hints
    if (dimensions == undefined) {
      newHints = new Set(
        Object.values(stream?.hints ?? {})
          .map((hint) => hint.fields)
          .flat(),
      );
    } else {
      newHints = new Set(
        dimensions
          .map(([newHints, stream_]) => {
            return stream_ === _streamName.split("/").slice(-1)[0]
              ? newHints
              : [];
          })
          .flat(),
      );
    }
    const runSources = signalSources(
      stream?.data_keys ?? {},
      useHints ? [...newHints] : null,
      rois,
      stream,
    );
    const resultSources = signalSources(
      resultDataKeys,
      useHints ? [] : null,
      rois,
      stream,
    );
    newSources = {
      ...runSources,
      ...resultSources,
    };
  }
  // We only want to update these aggregates when they change to let
  // them be dependencies.
  if (JSON.stringify(sources.current) !== JSON.stringify(newSources)) {
    sources.current = newSources;
  }
  if (!setsAreEqual(hints.current, newHints)) {
    hints.current = newHints;
  }
  // Callback for getting the source when the signal changes
  const setSignal = useCallback(
    (signal: string | null) => {
      const source = signal != null ? sources.current[signal] : null;
      setSource(axis, source);
    },
    [setSource, axis],
  );

  // We only want a new object if the things in it have actually changed
  const newSignalNames = new Set(Object.keys(sources.current));
  if (!setsAreEqual(signalNames.current, newSignalNames)) {
    signalNames.current = newSignalNames;
  }

  let signalWidget;
  if (_streamName) {
    signalWidget = (
      // We needed signal picker to be a separate component because we
      // can't run the use hook if there's no stream. Maybe
      // signalpicker can be combined with sourcePicker.
      <>
        <SignalPicker
          signalNames={signalNames.current}
          setSignal={setSignal}
          disabled={disabled}
          localKey={`${localKey}-${_streamName}`}
        />
      </>
    );
  } else {
    signalWidget = <></>;
  }
  return (
    <>
      {streamName == null ? (
        <select
          className="select join-item"
          value={_streamName}
          disabled={disabled || streamName != null}
          onChange={(e) => {
            setActiveStream(e.currentTarget.value);
          }}
        >
          {streamNames.map((streamName, idx) => {
            return (
              <option value={streamName} key={`${localKey}-stream${idx}`}>
                {streamName}/
              </option>
            );
          })}
        </select>
      ) : (
        <></>
      )}
      {signalWidget}
    </>
  );
};

/**
 * A component for choosing a stream/signal for x, signal and reference axes.
 *
 * Choices will be saved to local storage and recalled on future renders
 * if possible.
 *
 * @param run - The bluesky run from which the stream/signal can be picked.
 * @param localKey - A unique label for the row. Is also used when
 *   saving choices to local storage.
 * @param hinted - If true, only hinted signals will be available.
 * @param setLineInfo - A callback that lets the parent component
 *   respond to changes in the selected streams/signals.
 * @param streamName - The name of the stream to use. If not null,
 *   changing streams will not be allowed from inside the component.
 * @param rois - Mapping of ROI names and ROIs for array data
 *   sources. Will produce additional signal names to choose a
 *   specific ROI for the array.
 */
const SourceRow = ({
  run,
  label,
  rowNum,
  hinted,
  setLineInfo,
  streamName,
  rois,
}: {
  run: Run;
  label: string;
  rowNum: number;
  hinted: boolean;
  setLineInfo: (rowNum: number, datum: LineInfo) => void;
  streamName: string | null;
  rois: { [key: string]: ROI[] };
}) => {
  const ourInfo = useRef<LineInfo>({ name: "<N/A>" });
  const dimensions = run.metadata.start?.hints?.dimensions ?? [];
  // Curried function so we can take the stream and signal, and build
  // the line definition
  const setSource = useCallback(
    (axis: Axis, source: DataSource | null) => {
      if (source == null) {
        delete ourInfo.current[axis];
      } else {
        ourInfo.current[axis] = source;
      }
      // Pass a copy so ours doesn't get mutated
      setLineInfo(rowNum, { ...ourInfo.current });
    },
    [setLineInfo, rowNum],
  );
  const [operation, setOperation] = useLastChoice<string>(
    "+",
    ["", ...Object.values(Operation)],
    `${label}-operation`,
  );
  const [inverted, setInverted] = useLastChoice<boolean>(
    false,
    [true, false],
    `${label}-inverted`,
  );
  const [logarithm, setLogarithm] = useLastChoice<boolean>(
    false,
    [true, false],
    `${label}-logarithm`,
  );
  const [derivative, setDerivative] = useLastChoice<boolean>(
    false,
    [true, false],
    `${label}-gradient`,
  );

  useEffect(() => {
    // Update the info object based on local parameters
    //
    // This effect doesn't touch the sources themselves, just the
    // other options, so we need to use the reference to make sure we
    // don't overwrite previous choices
    const newOperation = operation !== "" ? (operation as Operation) : null;
    ourInfo.current["operation"] = newOperation;
    ourInfo.current["inverted"] = inverted;
    ourInfo.current["logarithm"] = logarithm;
    ourInfo.current["derivative"] = derivative;
    setLineInfo(rowNum, { ...ourInfo.current });
  }, [operation, inverted, logarithm, derivative, rowNum, setLineInfo]);

  const normalMode = () => {
    setOperation("");
    setInverted(false);
    setLogarithm(false);
  };
  const fluoroMode = () => {
    setOperation(Operation.DIVIDE);
    setInverted(false);
    setLogarithm(false);
  };
  const transMode = () => {
    setOperation(Operation.DIVIDE);
    setInverted(true);
    setLogarithm(true);
  };

  return (
    <>
      <tr>
        <td>{label}</td>
        <td>
          <div className="join">
            <SourcePicker
              run={run}
              localKey={label + "-X"}
              dimensions={dimensions}
              useHints={hinted}
              axis={"x"}
              setSource={setSource}
              streamName={streamName}
              rois={rois}
            />
          </div>
        </td>
        <td>
          <div className="join">
            <SourcePicker
              run={run}
              localKey={label + "-sig"}
              useHints={hinted}
              axis={"s"}
              setSource={setSource}
              streamName={streamName}
              rois={rois}
            />
          </div>
        </td>
        <td>
          <div className="join">
            <select
              className="select join-item"
              aria-label={`Row ${label} reference operation`}
              value={operation}
              onChange={(e) => setOperation(e.currentTarget.value)}
            >
              <option></option>
              {Object.entries(Operation).map(([key, val]) => {
                return <option key={`${label}-operation-${key}`}>{val}</option>;
              })}
            </select>
            <SourcePicker
              run={run}
              localKey={`${label}-ref`}
              useHints={hinted}
              disabled={operation === ""}
              axis={"r"}
              setSource={setSource}
              streamName={streamName}
              rois={rois}
            />
          </div>
        </td>
      </tr>
      <tr>
        <td></td>
        <td colSpan={3} className=" text-center">
          <div className="space-x-4 inline">
            <div className="inline">
              <span className="mr-2">Presets:</span>
              <div className="join">
                <button
                  className="btn btn-soft join-item"
                  aria-description="Set the plotting options for a simple line plot."
                  aria-label={`Row ${label} simple preset`}
                  name={`${label}-simple-preset`}
                  onClick={normalMode}
                >
                  <InlineMath math="S" />
                </button>
                <button
                  className="btn btn-soft join-item"
                  aria-description="Set the plotting options for a fluorescence measurement."
                  aria-label={`Row ${label} fluorescence preset`}
                  name={`${label}-fluorescence-preset`}
                  onClick={fluoroMode}
                >
                  <InlineMath math="\frac{S}{R}" />
                </button>
                <button
                  className="btn btn-soft join-item"
                  aria-description="Set the plotting options for a transmission measurement."
                  aria-label={`Row ${label} transmission preset`}
                  name={`${label}-transmission-preset`}
                  onClick={transMode}
                >
                  <InlineMath math="\ln \frac{R}{S}" />
                </button>
              </div>
            </div>
            <label className="label">
              <input
                type="checkbox"
                className="checkbox"
                checked={inverted}
                onChange={(e) => setInverted(e.target.checked)}
              />
              Inverted <InlineMath math="\big(\frac{1}{y}\big)" />
            </label>
            <label className="label">
              <input
                type="checkbox"
                className="checkbox"
                checked={logarithm}
                onChange={(e) => setLogarithm(e.target.checked)}
              />
              Natural logarithm
            </label>
            {/* Need to get a good gradient function. */}
            <div
              className="tooltip"
              data-tip="Show the derivative/gradient of the vertical signal with respect to horizontal."
            >
              <label className="label disabled">
                <input
                  type="checkbox"
                  className="checkbox"
                  checked={derivative}
                  onChange={(e) => setDerivative(e.target.checked)}
                />
                Derivative
              </label>
            </div>
          </div>
        </td>
      </tr>
    </>
  );
};

/** A component for selecting multiple stream/signal combinations from
a single bluesky run.

 * Choices will be saved to local storage and recalled on future renders
 * if possible.
 * 
 * @param run - The bluesky run from which the stream/signal can be picked.
 * @param lineInfos - The existing line infos.
 * @param setLineInfos - A callback that lets the parent component
 *   respond to changes in the selected streams/signals.
 * @param rois - Mapping of ROI names and ROIs for array data
 *   sources. Will produce additional signal names to choose a
 *   specific ROI for the array.
 */
export const SingleRunPicker = ({
  run,
  lineInfos,
  setLineInfos,
  rois,
}: {
  run: Run;
  lineInfos: LineInfo[];
  setLineInfos: (data: LineInfo[]) => void;
  rois: { [key: string]: ROI[] };
}) => {
  const [linkStreams, setLinkStreams] = useState<boolean>(true);
  const [hinted, setHinted] = useState<boolean>(true);
  const [numRows, setNumRows] = useState<number>(1);
  const { streams } = useStreams(run.path);
  const streamNames = Object.keys(streams);
  const [globalStream, setGlobalStream] = useLastChoice<string>(
    streamNames[0],
    streamNames,
    "linked-stream",
  );
  const addRow = () => {
    setNumRows((prev) => prev + 1);
  };
  const dropRow = () => {
    setNumRows((prev) => Math.max(prev - 1, 0));
  };
  const rowNumbers = [...Array(numRows).keys()];
  const setLineInfo = useCallback(
    (rowNum: number, info: LineInfo) => {
      const newInfos = [
        ...lineInfos.slice(0, rowNum),
        info,
        ...lineInfos.slice(rowNum + 1),
      ];
      // We need to only update on changes to avoid endless recursion
      const hasChanged = !isEqual(lineInfos, newInfos);
      if (hasChanged) {
        setLineInfos(newInfos);
      }
    },
    [lineInfos, setLineInfos],
  );
  return (
    <>
      <div>
        <div className="join">
          <button className="btn btn-sm join-item" onClick={dropRow}>
            −
          </button>
          <button className="btn btn-sm join-item" onClick={addRow}>
            +
          </button>
        </div>
        <label htmlFor="hintedCheckbox">Hinted Only</label>
        <input
          className="checkbox"
          id="hintedCheckbox"
          type="checkbox"
          checked={hinted}
          onChange={(e) => {
            setHinted(e.currentTarget.checked);
          }}
        />
        <label htmlFor="linkStreamsCheckbox">
          <LinkIcon className="inline size-6" /> Link Streams
        </label>
        <input
          className="checkbox"
          id="linkStreamsCheckbox"
          type="checkbox"
          checked={linkStreams}
          onChange={(e) => {
            setLinkStreams(e.currentTarget.checked);
          }}
        />
        <select
          className="select join-item"
          disabled={!linkStreams}
          value={globalStream}
          onChange={(e) => {
            setGlobalStream(e.currentTarget.value);
          }}
        >
          {streamNames.map((streamName: string) => (
            <option key={`global-stream-${streamName}`}>{streamName}</option>
          ))}
        </select>
      </div>
      <table className="table">
        <thead>
          <tr>
            <th></th>
            <th>Horizontal</th>
            <th>Signal</th>
            <th>Reference</th>
          </tr>
        </thead>
        <tbody>
          {rowNumbers.map((rowNum) => {
            return (
              <SourceRow
                run={run}
                label={String(rowNum)}
                key={rowNum}
                rowNum={rowNum}
                streamName={linkStreams ? (globalStream ?? null) : null}
                hinted={hinted}
                setLineInfo={setLineInfo}
                rois={rois}
              />
            );
          })}
        </tbody>
      </table>
    </>
  );
};
