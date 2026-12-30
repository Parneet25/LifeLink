import assert from "node:assert/strict";
import { test } from "node:test";

globalThis.window = {};
const { LifeLinkMapEngine, groupDonorsByCityAndState } = await import("../js/map.js");

test("donor map groups normalized city and state separately", () => {
  const { groups, hasUnmappedLocations } = groupDonorsByCityAndState([
    { city: "Test City", state: "North Region", bloodGroup: "O+" },
    { city: " test   city ", state: " north region ", bloodGroup: "A+" },
    { city: "Test City", state: "South Region", bloodGroup: "B+" },
    { city: "Test City", state: "", bloodGroup: "AB+" }
  ]);

  assert.equal(groups.length, 2);
  assert.deepEqual(groups.map(group => [group.cityName, group.state, group.count]), [
    ["Test City", "North Region", 2],
    ["Test City", "South Region", 1]
  ]);
  assert.equal(hasUnmappedLocations, true);
});

test("unknown and ambiguous cities have no map coordinates", () => {
  const map = new LifeLinkMapEngine();

  assert.equal(map.getCoordinatesForCity("Unknown Test City", "Test State"), null);
  assert.equal(map.getCoordinatesForCity("Gurugram"), null);
  assert.notEqual(map.getCoordinatesForCity("Mysuru"), null);
  assert.deepEqual(map.getCoordinatesForCity("Gurugram", "Haryana"), {
    lat: 28.4595,
    lng: 77.0266
  });
});

test("unknown donor locations create no marker and show list-view guidance", async () => {
  const previousDocument = globalThis.document;
  const previousDonors = window.LifeLinkDB;
  let notice = null;
  const container = {
    querySelector: () => notice,
    appendChild: element => { notice = element; }
  };
  globalThis.document = {
    getElementById: () => ({ closest: () => container }),
    createElement: () => ({
      dataset: {},
      style: {},
      setAttribute() {},
      textContent: ""
    })
  };
  window.LifeLinkDB = {
    getDonors: async () => [{
      city: "Unknown Test City",
      state: "Test State",
      bloodGroup: "O+"
    }]
  };

  try {
    const map = new LifeLinkMapEngine();
    map.isLeafletActive = true;
    map.mapInstance = { removeLayer() {} };
    await map.plotDonorCityMarkers();

    assert.equal(map.markers.length, 0);
    assert.match(notice.textContent, /Use List View/);
  } finally {
    globalThis.document = previousDocument;
    window.LifeLinkDB = previousDonors;
  }
});

test("city marker selection carries the state into donor filtering", async () => {
  const previousDocument = globalThis.document;
  const previousLeaflet = globalThis.L;
  const previousDonors = window.LifeLinkDB;
  const previousApp = window.LifeLinkApp;
  let markerOptions;
  let popup;
  let selectedLocation;
  globalThis.document = {
    getElementById: () => ({ closest: () => ({ querySelector: () => null, appendChild() {} }) }),
    createElement: tagName => {
      const element = {
        tagName,
        style: {},
        listeners: {},
        addEventListener(name, callback) {
          this.listeners[name] = callback;
        },
        append(...children) {
          this.children = children;
        }
      };
      return element;
    }
  };
  globalThis.L = {
    divIcon: () => ({}),
    marker: (_coordinates, options) => {
      markerOptions = options;
      return {
        addTo() { return this; },
        bindPopup(content) {
          popup = content;
          return this;
        }
      };
    }
  };
  window.LifeLinkDB = {
    getDonors: async () => [{
      city: "Ludhiana",
      state: "Punjab",
      bloodGroup: "O+"
    }]
  };
  window.LifeLinkApp = {
    filterByCity: (city, state) => { selectedLocation = [city, state]; }
  };

  try {
    const map = new LifeLinkMapEngine();
    map.isLeafletActive = true;
    map.mapInstance = { removeLayer() {} };
    await map.plotDonorCityMarkers();

    assert.equal(markerOptions.title, "Ludhiana, Punjab");
    const selectButton = popup.children.find(element => element.tagName === "button");
    assert.equal(selectButton.textContent, "View Donors in Ludhiana, Punjab");
    selectButton.listeners.click();
    assert.deepEqual(selectedLocation, ["Ludhiana", "Punjab"]);
  } finally {
    globalThis.document = previousDocument;
    globalThis.L = previousLeaflet;
    window.LifeLinkDB = previousDonors;
    window.LifeLinkApp = previousApp;
  }
});
