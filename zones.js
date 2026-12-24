/* Project SUMV, version 0.2.13. Change ID: SUMV-0.1.1-zones. Date 2026-12-17.
   Purpose: zone TABLES as DATA (not logic). Each zone = centre bearing and width, in degrees
   clockwise from NORTH (0 = up on the screen). Logic lives in geometry.js and core.js.

   16 zones (SOURCE: owner's sheet "Bar Graph", order NE..NNE clockwise from NE).
     Each zone is 22.5 degrees wide and CENTRED on its named direction (N = -11.25 .. +11.25).

   12 zones (SOURCE: owner's image; CONFIRMED by owner 17 Dec 2026: "Do you confirm they sit
     15 degrees either side of each label - YES"). Each zone is 30 degrees wide, centred on
     N, N-NE, E-NE, E, E-SE, S-SE, S, S-SW, W-SW, W, W-NW, N-NW (bearings 0, 30, ..., 330).
   North is fixed UP. The owner's images show N on the right: do NOT copy that. */
(function (root) {
  const dirs16 = ["N","NNE","NE","ENE","E","ESE","SE","SSE","S","SSW","SW","WSW","W","WNW","NW","NNW"];
  // ELEMENT mapping: read from the owner's image of the 16-zone chakra, 17 Dec 2026.
  // Owner to confirm. Changing it is a one-line edit per zone (element and elementColour).
  // Colours: blue = water (hatched), green = air, red = fire, yellow = earth. Null = no colour in the image.
  // NE is not named in the owner's reading: stored as null and FLAGGED as uncertain.
  const ELEMENT_COLOURS = {
    water: { name: "blue", hex: "#3d7bd9", hatched: true },
    air:   { name: "green", hex: "#b6e3a6" },
    fire:  { name: "red", hex: "#f4a6a0" },
    earth: { name: "yellow", hex: "#f2d45c" }
  };
  const EL = { NNW: "water", N: "water", NNE: "water", ENE: "air", E: "air", ESE: "air", SE: "fire", SSE: "fire", SSW: "earth", SW: "earth" };
  const ZONES_16 = [
    { name: "NE", centre: 45 }, { name: "ENE", centre: 67.5 }, { name: "E", centre: 90 },
    { name: "ESE", centre: 112.5 }, { name: "SE", centre: 135 }, { name: "SSE", centre: 157.5 },
    { name: "S", centre: 180 }, { name: "SSW", centre: 202.5 }, { name: "SW", centre: 225 },
    { name: "WSW", centre: 247.5 }, { name: "W", centre: 270 }, { name: "WNW", centre: 292.5 },
    { name: "NW", centre: 315 }, { name: "NNW", centre: 337.5 }, { name: "N", centre: 0 },
    { name: "NNE", centre: 22.5 }
  ].map(z => {
    const element = EL[z.name] || null;
    return { ...z, width: 22.5, element, elementColour: element ? ELEMENT_COLOURS[element].name : null,
      uncertain: z.name === "NE" };
  });
  // Order above is NE..NNE clockwise from NE, as in the sheet, with N and NNE at the end.
  // The sheet's N zone is centred on 0 degrees: its range is -11.25 .. +11.25.

  const ZONES_12 = [
    { name: "N", centre: 0 }, { name: "N-NE", centre: 30 },
    { name: "E-NE", centre: 60 }, { name: "E", centre: 90 },
    { name: "E-SE", centre: 120 }, { name: "S-SE", centre: 150 },
    { name: "S", centre: 180 }, { name: "S-SW", centre: 210 },
    { name: "W-SW", centre: 240 }, { name: "W", centre: 270 },
    { name: "W-NW", centre: 300 }, { name: "N-NW", centre: 330 }
  ].map(z => ({ ...z, width: 30 }));

  const api = { ZONES_16, ZONES_12, dirs16, ELEMENT_COLOURS };
  if (typeof module !== "undefined") module.exports = api;
  root.SUMV_ZONES = api;
})(typeof window !== "undefined" ? window : globalThis);
