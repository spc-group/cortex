import "@testing-library/jest-dom/vitest";
import * as zarr from "zarrita";
import type { FetchStore } from "zarrita";
import axios from "axios";
import { useContext } from "react";
import { describe, it, vi, afterEach, expect } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";

import { TiledProvider, TiledContext } from "./";

afterEach(() => {
  vi.restoreAllMocks();
  cleanup();
});

const MockComponent = ({ catalog }: { catalog: "runs" | "results" }) => {
  const ctx = useContext(TiledContext)[catalog];
  const zarrStore = ctx.zarrRoot?.store as FetchStore;
  const zarrUrl = new URL(zarrStore.url);
  const axiosClient = ctx.restClient;
  return (
    <>
      <div data-testid="uri">{ctx.baseUri}</div>
      <div data-testid="catalog">{ctx.path}</div>
      <div data-testid="ws">{ctx.websocketsUri}</div>
      <div data-testid="zarr-uri">{zarrUrl.href}</div>
      <div data-testid="axios-uri">{axiosClient?.defaults?.baseURL}</div>
    </>
  );
};

describe("the TiledProvider component", () => {
  it("provides the Tiled base uri", () => {
    render(
      <TiledProvider uri="http://localhost:0">
        <MockComponent catalog="runs" />
      </TiledProvider>,
    );
    expect(screen.getByTestId("uri").innerHTML).toEqual(
      "http://localhost:0/api/v1",
    );
  });
  it("provides the websockets uri", () => {
    render(
      <TiledProvider uri="http://localhost:0">
        <MockComponent catalog="runs" />
      </TiledProvider>,
    );
    expect(screen.getByTestId("ws").innerHTML).toEqual(
      "ws://localhost:0/api/v1/stream/single",
    );
  });
  it("upgrade websockets uri to wss", () => {
    render(
      <TiledProvider uri="https://localhost:0">
        <MockComponent catalog="runs" />
      </TiledProvider>,
    );
    expect(screen.getByTestId("ws").innerHTML).toEqual(
      "wss://localhost:0/api/v1/stream/single",
    );
  });
  it("provides an explicit axios root", () => {
    const client = axios.create({ baseURL: "http://localhost:0/" });
    render(
      <TiledProvider axiosClient={client}>
        <MockComponent catalog="runs" />
      </TiledProvider>,
    );
    expect(screen.getByTestId("axios-uri").innerHTML).toEqual(
      "http://localhost:0/",
    );
  });
  it("provides an default axios root", () => {
    render(
      <TiledProvider uri="http://localhost:0">
        <MockComponent catalog="runs" />
      </TiledProvider>,
    );
    expect(screen.getByTestId("axios-uri").innerHTML).toEqual(
      "http://localhost:0/api/v1",
    );
  });
  it("provides an explicit zarr root", () => {
    const root = zarr.root(new zarr.FetchStore("http://localhost:0"));
    render(
      <TiledProvider zarrRoot={root}>
        <MockComponent catalog="runs" />
      </TiledProvider>,
    );
    expect(screen.getByTestId("zarr-uri").innerHTML).toEqual(
      "http://localhost:0/",
    );
  });
  it("provides a default zarr root", () => {
    render(
      <TiledProvider uri="http://localhost:0">
        <MockComponent catalog="runs" />
      </TiledProvider>,
    );
    expect(screen.getByTestId("zarr-uri").innerHTML).toEqual(
      "http://localhost:0/zarr/v3",
    );
  });
  it("parses the base URI path", () => {
    // We should be able to use something like
    // http://tiled.example.com/my_group/ as a root path
    render(
      <TiledProvider uri="http://localhost:0/path_root/api/v1/metadata/thecatalog">
        <MockComponent catalog="runs" />
      </TiledProvider>,
    );
    expect(screen.getByTestId("uri").innerHTML).toEqual(
      "http://localhost:0/path_root/api/v1",
    );
    expect(screen.getByTestId("ws").innerHTML).toEqual(
      "ws://localhost:0/path_root/api/v1/stream/single",
    );
    expect(screen.getByTestId("zarr-uri").innerHTML).toEqual(
      "http://localhost:0/path_root/zarr/v3",
    );
    expect(screen.getByTestId("catalog").innerHTML).toEqual("thecatalog/");
  });
  it("parses the results URI path", () => {
    // We should be able to use something like
    // http://tiled.example.com/my_group/ as a root path
    render(
      <TiledProvider resultsUri="http://localhost:0/path_root/api/v1/metadata/myresults">
        <MockComponent catalog="results" />
      </TiledProvider>,
    );
    expect(screen.getByTestId("uri").innerHTML).toEqual(
      "http://localhost:0/path_root/api/v1",
    );
    expect(screen.getByTestId("ws").innerHTML).toEqual(
      "ws://localhost:0/path_root/api/v1/stream/single",
    );
    expect(screen.getByTestId("zarr-uri").innerHTML).toEqual(
      "http://localhost:0/path_root/zarr/v3",
    );
    expect(screen.getByTestId("catalog").innerHTML).toEqual("myresults/");
  });
  it("uses the baseUri for results", () => {
    // We should be able to use something like
    // http://tiled.example.com/my_group/ as a root path
    render(
      <TiledProvider uri="http://localhost:0/path_root/api/v1/metadata/mycatalog">
        <MockComponent catalog="results" />
      </TiledProvider>,
    );
    expect(screen.getByTestId("uri").innerHTML).toEqual(
      "http://localhost:0/path_root/api/v1",
    );
    expect(screen.getByTestId("ws").innerHTML).toEqual(
      "ws://localhost:0/path_root/api/v1/stream/single",
    );
    expect(screen.getByTestId("zarr-uri").innerHTML).toEqual(
      "http://localhost:0/path_root/zarr/v3",
    );
    expect(screen.getByTestId("catalog").innerHTML).toEqual("mycatalog/");
  });
});
