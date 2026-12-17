/* Project SUMV, version 0.1.1. Change ID: SUMV-0.1.1-zones. Date 2026-12-17.
   Purpose: zone TABLES as DATA (not logic). Each zone = centre bearing and width, in degrees
   clockwise from NORTH (0 = up on the screen). Logic lives in geometry.js and core.js.

   16 zones (SOURCE: owner's sheet "Bar Graph", order NE..NNE clockwise from NE).
     Each zone is 22.5 degrees wide and CENTRED on its named direction (N = -11.25 .. +11.25).

   12 zones (SOURCE: owner's image). Each zone is 30 degrees wide.
     INFERRED from owner image, CONFIRM: the centre bearings below (0,30,...,330) are
     inferred from the 12 labels N, N-NE, E-NE, E, E-SE, S-SE, S, S-SW, W-SW, W, W-NW, N-NW.
     Owner must confirm these offsets before release.
   North is fixed UP. The owner's images show N on the right: do NOT copy that. */
(function (root) {
  const dirs16 = ["N","NNE","NE","ENE","E","ESE","SE","SSE","S","SSW","SW","WSW","W","WNW","NW","NNW"];
  const ZONES_16 = [
    { name: "NE", centre: 45 }, { name: "ENE", centre: 67.5 }, { name: "E", centre: 90 },
    { name: "ESE", centre: 112.5 }, { name: "SE", centre: 135 }, { name: "SSE", centre: 157.5 },
    { name: "S", centre: 180 }, { name: "SSW", centre: 202.5 }, { name: "SW", centre: 225 },
    { name: "WSW", centre: 247.5 }, { name: "W", centre: 270 }, { name: "WNW", centre: 292.5 },
    { name: "NW", centre: 315 }, { name: "NNW", centre: 337.5 }, { name: "N", centre: 0 },
    { name: "NNE", centre: 22.5 }
  ].map(z => ({ ...z, width: 22.5 }));
  // Order above is NE..NNE clockwise from NE, as in the sheet, with N and NNE at the end.
  // The sheet's N zone is centred on 0 degrees: its range is -11.25 .. +11.25.

  const ZONES_12 = [
    { name: "N", centre: 0 }, { name: "N-NE", centre: 30, inferred: true },
    { name: "E-NE", centre: 60, inferred: true }, { name: "E", centre: 90 },
    { name: "E-SE", centre: 120, inferred: true }, { name: "S-SE", centre: 150, inferred: true },
    { name: "S", centre: 180 }, { name: "S-SW", centre: 210, inferred: true },
    { name: "W-SW", centre: 240, inferred: true }, { name: "W", centre: 270 },
    { name: "W-NW", centre: 300, inferred: true }, { name: "N-NW", centre: 330, inferred: true }
  ].map(z => ({ ...z, width: 30 }));

  const api = { ZONES_16, ZONES_12, dirs16 };
  if (typeof module !== "undefined") module.exports = api;
  root.SUMV_ZONES = api;
})(typeof window !== "undefined" ? window : globalThis);
