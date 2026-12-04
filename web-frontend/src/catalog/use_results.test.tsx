import "@testing-library/jest-dom/vitest";
import type { ReactElement } from "react";
import { render, screen, cleanup, act } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter } from "react-router";
import { vi, describe, it, expect, afterEach } from "vitest";

import { useResults } from "./use_results";

vi.mock("../tiled", async (importOriginal) => {
  return {
    ...(await importOriginal()),
    useSearch: () => ({
      data: [
        {
          id: "3456",
          attributes: {
            ancestors: ["results"],
            structure_family: "composite",
            specs: ["ResultSpec"],
            metadata: {
              data_keys: { I0: {}, It: {} },
              hints: ["I0"],
              time: 525600,
              uid: "0000-11234",
            },
          },
        },
      ],
      isLoading: false,
      error: null,
      count: 1,
      readyState: 0,
      timestamp: 0,
    }),
  };
});
afterEach(() => {
  vi.restoreAllMocks();
  cleanup();
});

const doRender = (elem: ReactElement) => {
  const queryClient = new QueryClient();
  return render(
    <BrowserRouter>
      <QueryClientProvider client={queryClient}>{elem}</QueryClientProvider>
    </BrowserRouter>,
  );
};

const stream = {
  uid: "123456",
  ancestors: [],
  structure_family: "composite",
  specs: [],
  data_keys: {},
  configuration: {},
  hints: {},
  time: 0,
  key: "123456",
};

// ancestors: string[];
// structure_family: string;
// specs: Spec[];
// data_keys: { [key: string]: DataKey };
// configuration: { [key: string]: { data?: { [key: string]: object } } };
// hints: { [key: string]: { fields: string[] } };
// time: number;
// uid: string;
// key: string;

const ResultsComponent = () => {
  const { results } = useResults(stream);
  return Object.entries(results).map(([key, result]) => (
    <div key={key}>
      <span data-testid="key">{key}</span>
      <span data-testid="ancestors">{JSON.stringify(result.ancestors)}</span>
      <span data-testid="structureFamily">{result.structureFamily}</span>
      <span data-testid="specs">{JSON.stringify(result.specs)}</span>
      <span data-testid="datakeys">
        {JSON.stringify(Object.keys(result.dataKeys))}
      </span>
      <span data-testid="hints">{JSON.stringify(result.hints)}</span>
      <span data-testid="time">{result.time}</span>
      <span data-testid="uid">{result.uid}</span>
    </div>
  ));
};

describe("useResults() hook", () => {
  it("returns stream names", async () => {
    await act(() => {
      doRender(<ResultsComponent />);
    });
    expect(screen.getByTestId("key").innerHTML).toEqual("3456");
    expect(screen.getByTestId("ancestors").innerHTML).toEqual(`["results"]`);
    expect(screen.getByTestId("structureFamily").innerHTML).toEqual(
      "composite",
    );
    expect(screen.getByTestId("specs").innerHTML).toEqual(`["ResultSpec"]`);
    expect(screen.getByTestId("datakeys").innerHTML).toEqual(`["I0","It"]`);
    expect(screen.getByTestId("hints").innerHTML).toEqual(`["I0"]`);
    expect(screen.getByTestId("time").innerHTML).toEqual("525600");
    expect(screen.getByTestId("uid").innerHTML).toEqual("0000-11234");
  });
});

// For reference: websocket payload when new stream is added
// {
//     "type": "container-child-created",
//     "sequence": 1,
//     "timestamp": "2026-01-13T09:34:18.032779",
//     "key": "primary",
//     "structure_family": "container",
//     "specs": [
//         {
//             "name": "BlueskyEventStream",
//             "version": "3.0"
//         },
//         {
//             "name": "composite",
//             "version": null
//         }
//     ],
//     "metadata": {
//         "configuration": {
//             "det": {
//                 "data": {
//                     "det-channel-1-mode": "Low Energy",
//                     "det-channel-2-mode": "Low Energy",
//                     "det-channel-3-mode": "Low Energy"
//                 },
//                 "timestamps": {
//                     "det-channel-1-mode": 1768190082.0479984,
//                     "det-channel-2-mode": 1768190082.0480897,
//                     "det-channel-3-mode": 1768190082.0481584
//                 },
//                 "data_keys": {
//                     "det-channel-1-mode": {
//                         "dtype": "string",
//                         "shape": [],
//                         "dtype_numpy": "|S40",
//                         "source": "soft://det-channel-1-mode",
//                         "choices": [
//                             "Low Energy",
//                             "High Energy"
//                         ]
//                     },
//                     "det-channel-2-mode": {
//                         "dtype": "string",
//                         "shape": [],
//                         "dtype_numpy": "|S40",
//                         "source": "soft://det-channel-2-mode",
//                         "choices": [
//                             "Low Energy",
//                             "High Energy"
//                         ]
//                     },
//                     "det-channel-3-mode": {
//                         "dtype": "string",
//                         "shape": [],
//                         "dtype_numpy": "|S40",
//                         "source": "soft://det-channel-3-mode",
//                         "choices": [
//                             "Low Energy",
//                             "High Energy"
//                         ]
//                     }
//                 }
//             },
//             "stage-x": {
//                 "data": {
//                     "stage-x-velocity": 1,
//                     "stage-x-units": "mm",
//                     "stage-x-acceleration_time": 0.5
//                 },
//                 "timestamps": {
//                     "stage-x-velocity": 1768190082.0470767,
//                     "stage-x-units": 1768190082.047165,
//                     "stage-x-acceleration_time": 1768190082.0471234
//                 },
//                 "data_keys": {
//                     "stage-x-velocity": {
//                         "dtype": "number",
//                         "shape": [],
//                         "dtype_numpy": "<f8",
//                         "source": "soft://stage-x-velocity"
//                     },
//                     "stage-x-units": {
//                         "dtype": "string",
//                         "shape": [],
//                         "dtype_numpy": "|S40",
//                         "source": "soft://stage-x-units"
//                     },
//                     "stage-x-acceleration_time": {
//                         "dtype": "number",
//                         "shape": [],
//                         "dtype_numpy": "<f8",
//                         "source": "soft://stage-x-acceleration_time"
//                     }
//                 }
//             }
//         },
//         "data_keys": {
//             "det-channel-1-value": {
//                 "dtype": "integer",
//                 "shape": [],
//                 "dtype_numpy": "<i8",
//                 "source": "soft://det-channel-1-value",
//                 "object_name": "det"
//             },
//             "det-channel-2-value": {
//                 "dtype": "integer",
//                 "shape": [],
//                 "dtype_numpy": "<i8",
//                 "source": "soft://det-channel-2-value",
//                 "object_name": "det"
//             },
//             "det-channel-3-value": {
//                 "dtype": "integer",
//                 "shape": [],
//                 "dtype_numpy": "<i8",
//                 "source": "soft://det-channel-3-value",
//                 "object_name": "det"
//             },
//             "stage-x": {
//                 "dtype": "number",
//                 "shape": [],
//                 "dtype_numpy": "<f8",
//                 "source": "soft://stage-x",
//                 "object_name": "stage-x"
//             }
//         },
//         "time": 1768318458.0044918,
//         "uid": "1dd6540d-1ed9-49a3-b8b1-08743119abf8",
//         "hints": {
//             "det": {
//                 "fields": [
//                     "det-channel-1-value",
//                     "det-channel-2-value",
//                     "det-channel-3-value"
//                 ]
//             },
//             "stage-x": {
//                 "fields": [
//                     "stage-x"
//                 ]
//             }
//         }
//     },
//     "data_sources": [],
//     "access_blob": {}
// }

// HTTP GET response for search
// /api/v1/search/3d811824-0747-44f9-b91d-05f7155f3a6d
//
// {
//     "data": [
//         {
//             "id": "primary",
//             "attributes": {
//                 "ancestors": [
//                     "3d811824-0747-44f9-b91d-05f7155f3a6d"
//                 ],
//                 "structure_family": "container",
//                 "specs": [
//                     {
//                         "name": "BlueskyEventStream",
//                         "version": "3.0"
//                     },
//                     {
//                         "name": "composite",
//                         "version": null
//                     }
//                 ],
//                 "metadata": {
//                     "uid": "1dd6540d-1ed9-49a3-b8b1-08743119abf8",
//                     "time": 1768318458.0044918,
//                     "hints": {
//                         "det": {
//                             "fields": [
//                                 "det-channel-1-value",
//                                 "det-channel-2-value",
//                                 "det-channel-3-value"
//                             ]
//                         },
//                         "stage-x": {
//                             "fields": [
//                                 "stage-x"
//                             ]
//                         }
//                     },
//                     "data_keys": {
//                         "stage-x": {
//                             "dtype": "number",
//                             "shape": [],
//                             "source": "soft://stage-x",
//                             "dtype_numpy": "<f8",
//                             "object_name": "stage-x"
//                         },
//                         "det-channel-1-value": {
//                             "dtype": "integer",
//                             "shape": [],
//                             "source": "soft://det-channel-1-value",
//                             "dtype_numpy": "<i8",
//                             "object_name": "det"
//                         },
//                         "det-channel-2-value": {
//                             "dtype": "integer",
//                             "shape": [],
//                             "source": "soft://det-channel-2-value",
//                             "dtype_numpy": "<i8",
//                             "object_name": "det"
//                         },
//                         "det-channel-3-value": {
//                             "dtype": "integer",
//                             "shape": [],
//                             "source": "soft://det-channel-3-value",
//                             "dtype_numpy": "<i8",
//                             "object_name": "det"
//                         }
//                     },
//                     "configuration": {
//                         "det": {
//                             "data": {
//                                 "det-channel-1-mode": "Low Energy",
//                                 "det-channel-2-mode": "Low Energy",
//                                 "det-channel-3-mode": "Low Energy"
//                             },
//                             "data_keys": {
//                                 "det-channel-1-mode": {
//                                     "dtype": "string",
//                                     "shape": [],
//                                     "source": "soft://det-channel-1-mode",
//                                     "choices": [
//                                         "Low Energy",
//                                         "High Energy"
//                                     ],
//                                     "dtype_numpy": "|S40"
//                                 },
//                                 "det-channel-2-mode": {
//                                     "dtype": "string",
//                                     "shape": [],
//                                     "source": "soft://det-channel-2-mode",
//                                     "choices": [
//                                         "Low Energy",
//                                         "High Energy"
//                                     ],
//                                     "dtype_numpy": "|S40"
//                                 },
//                                 "det-channel-3-mode": {
//                                     "dtype": "string",
//                                     "shape": [],
//                                     "source": "soft://det-channel-3-mode",
//                                     "choices": [
//                                         "Low Energy",
//                                         "High Energy"
//                                     ],
//                                     "dtype_numpy": "|S40"
//                                 }
//                             },
//                             "timestamps": {
//                                 "det-channel-1-mode": 1768190082.0479984,
//                                 "det-channel-2-mode": 1768190082.0480897,
//                                 "det-channel-3-mode": 1768190082.0481584
//                             }
//                         },
//                         "stage-x": {
//                             "data": {
//                                 "stage-x-units": "mm",
//                                 "stage-x-velocity": 1.0,
//                                 "stage-x-acceleration_time": 0.5
//                             },
//                             "data_keys": {
//                                 "stage-x-units": {
//                                     "dtype": "string",
//                                     "shape": [],
//                                     "source": "soft://stage-x-units",
//                                     "dtype_numpy": "|S40"
//                                 },
//                                 "stage-x-velocity": {
//                                     "dtype": "number",
//                                     "shape": [],
//                                     "source": "soft://stage-x-velocity",
//                                     "dtype_numpy": "<f8"
//                                 },
//                                 "stage-x-acceleration_time": {
//                                     "dtype": "number",
//                                     "shape": [],
//                                     "source": "soft://stage-x-acceleration_time",
//                                     "dtype_numpy": "<f8"
//                                 }
//                             },
//                             "timestamps": {
//                                 "stage-x-units": 1768190082.047165,
//                                 "stage-x-velocity": 1768190082.0470767,
//                                 "stage-x-acceleration_time": 1768190082.0471234
//                             }
//                         }
//                     }
//                 },
//                 "structure": {
//                     "contents": null,
//                     "count": 1
//                 },
//                 "access_blob": {},
//                 "sorting": [
//                     {
//                         "key": "",
//                         "direction": 1
//                     }
//                 ],
//                 "data_sources": null
//             },
//             "links": {
//                 "self": "http://fedorov.xray.aps.anl.gov:8022/api/v1/metadata/3d811824-0747-44f9-b91d-05f7155f3a6d/primary",
//                 "search": "http://fedorov.xray.aps.anl.gov:8022/api/v1/search/3d811824-0747-44f9-b91d-05f7155f3a6d/primary",
//                 "full": "http://fedorov.xray.aps.anl.gov:8022/api/v1/container/full/3d811824-0747-44f9-b91d-05f7155f3a6d/primary"
//             },
//             "meta": null
//         }
//     ],
//     "error": null,
//     "links": {
//         "self": "http://fedorov.xray.aps.anl.gov:8022/api/v1/search/3d811824-0747-44f9-b91d-05f7155f3a6d?page[offset]=0&page[limit]=100",
//         "first": "http://fedorov.xray.aps.anl.gov:8022/api/v1/search/3d811824-0747-44f9-b91d-05f7155f3a6d?page[offset]=0&page[limit]=100",
//         "last": "http://fedorov.xray.aps.anl.gov:8022/api/v1/search/3d811824-0747-44f9-b91d-05f7155f3a6d?page[offset]=0&page[limit]=100",
//         "next": null,
//         "prev": null
//     },
//     "meta": {
//         "count": 1
//     }
// }
