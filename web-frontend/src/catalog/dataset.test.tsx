import "@testing-library/jest-dom/vitest";
import * as zarr from "zarrita";
import { expect, describe, beforeEach, afterEach, it } from "vitest";
import { render, screen, cleanup, within } from "@testing-library/react";

import { useDatasets } from "./dataset";
import { TiledProvider } from "../tiled";
import type { DataSource } from "./types";

let root: zarr.Location<zarr.Mutable>;
beforeEach(async () => {
  const zmap = new Map();
  root = zarr.root(zmap);
  await zarr.create(root);
  const spamZarray = await zarr.create(root.resolve("spam"), {
    data_type: "int32",
    shape: [11],
    chunk_shape: [11],
  });
  zarr.set(spamZarray, [1], 25);
  const spamtsZarray = await zarr.create(root.resolve("ts_spam"), {
    data_type: "int32",
    shape: [11],
    chunk_shape: [11],
  });
  zarr.set(spamtsZarray, [1], 300);
  const zarray = await zarr.create(root.resolve("eggs"), {
    data_type: "int32",
    shape: [11, 24, 32],
    chunk_shape: [1, 24, 32],
  });
  for (let i = 0; i < zarray.shape[0]; i++) {
    zarr.set(zarray, [i, null, null], i);
  }
  await zarr.create(root.resolve("ts_eggs"), {
    data_type: "int32",
    shape: [11],
    chunk_shape: [11],
  });
});

afterEach(() => {
  cleanup();
});

describe("the useDatasets() hook", () => {
  const MockComponent = ({
    sources,
  }: {
    sources: { [key: string]: DataSource };
  }) => {
    const { datasets, isLoading } = useDatasets(sources);
    return (
      <>
        <div>Loading: {JSON.stringify(isLoading)}</div>
        {Object.entries(datasets).map(([name, ds]) => {
          const arr =
            ds?.values.data != null
              ? Array.from(ds.values.data as number[])
              : null;
          const ts =
            ds?.timestamps?.data != null
              ? Array.from(ds.timestamps.data as number[])
              : null;
          return (
            <div key={name}>
              <span>{name}</span>:{" "}
              <span data-testid="values">{JSON.stringify(arr)}</span>
              <span>{name}</span>:{" "}
              <span data-testid="timestamps">{JSON.stringify(ts)}</span>
            </div>
          );
        })}
      </>
    );
  };
  it("loads a 1D dataset", async () => {
    const sources = {
      spam: {
        name: "spam",
        path: "spam",
        timestampPath: null,
        dataKey: {
          dtype: "number",
          shape: [11],
          source: "",
        },
      },
    };
    render(
      <TiledProvider zarrRoot={root} uri="http://localhost:0">
        <MockComponent sources={sources} />
      </TiledProvider>,
    );
    await screen.findByText("Loading: false");
    const valsElement = screen.getByTestId("values");
    expect(valsElement).toBeInTheDocument();
    await within(valsElement).findByText("[0,25,0,0,0,0,0,0,0,0,0]");
  });
  it("loads timestamps", async () => {
    const sources = {
      spam: {
        name: "spam",
        path: "spam",
        timestampPath: null,
        dataKey: {
          dtype: "number",
          shape: [11],
          source: "",
        },
      },
    };
    render(
      <TiledProvider zarrRoot={root} uri="http://localhost:0">
        <MockComponent sources={sources} />
      </TiledProvider>,
    );
    await screen.findByText("Loading: false");
    const timestampsElement = screen.getByTestId("timestamps");
    expect(timestampsElement).toBeInTheDocument();
    await within(timestampsElement).findByText("[0,300,0,0,0,0,0,0,0,0,0]");
  });
  it("reduces a 3D dataset", async () => {
    const sources = {
      eggs: {
        name: "eggs",
        path: "eggs",
        timestampPath: null,
        dataKey: {
          dtype: "array",
          shape: [11, 24, 32],
          source: "",
        },
      },
    };
    render(
      <TiledProvider zarrRoot={root} uri="http://localhost:0">
        <MockComponent sources={sources} />
      </TiledProvider>,
    );
    await screen.findByText("Loading: false");
    const valsElement = screen.getByTestId("values");
    expect(valsElement).toBeInTheDocument();
    await within(valsElement).findByText(
      "[0,768,1536,2304,3072,3840,4608,5376,6144,6912,7680]",
    );
  });
});
