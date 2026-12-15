import test from "node:test";
import assert from "node:assert/strict";
import {
  findNearestHubLocation,
  isSameCityOrNearby,
  resolveCoordinates,
} from "@/lib/geo";

test("resolveCoordinates matches known metro localities and falls back cleanly", () => {
  const hsr = resolveCoordinates("Bengaluru", "HSR Layout");
  assert.equal(hsr.lat, 12.9121);
  assert.equal(hsr.lng, 77.6446);

  const customPune = resolveCoordinates("Pune", "Wakad");
  assert.equal(customPune.lat, 18.56);
});

test("findNearestHubLocation maps GPS coordinates to nearest metro locality", () => {
  const nearest = findNearestHubLocation(19.06, 72.83);
  assert.equal(nearest.city, "Mumbai");
  assert.equal(nearest.locality, "Bandra West");
});

test("isSameCityOrNearby keeps same-city and nearby flatmates while filtering distant cities", () => {
  const anchor = { city: "Bengaluru", lat: 12.9121, lng: 77.6446 };

  // Same city (Koramangala)
  const koramangala = isSameCityOrNearby(
    anchor,
    { city: "Bengaluru", lat: 12.9352, lng: 77.6245 },
    10
  );
  assert.equal(koramangala.matched, true);
  assert.equal(koramangala.sameCity, true);
  assert.ok(koramangala.km < 5);

  // Far different city (Mumbai)
  const mumbai = isSameCityOrNearby(
    anchor,
    { city: "Mumbai", lat: 19.0596, lng: 72.8295 },
    15
  );
  assert.equal(mumbai.matched, false);
  assert.equal(mumbai.sameCity, false);
});
