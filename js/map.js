/**
 * LIFELINK — MAP INTEGRATION MODULE (LEAFLET & GOOGLE MAPS DUAL ENGINE)
 * LifeLink privacy-safe donor map integration
 * Privacy-safe mapping: groups discoverable donors by city and state only.
 * No exact addresses are ever geocoded or displayed.
 */

import { LIFELINK_CONFIG } from "./config.js";

function normalizeLocationPart(value) {
  return typeof value === "string" ? value.trim().replace(/\s+/g, " ").toLowerCase() : "";
}

function displayLocationPart(value) {
  return typeof value === "string" ? value.trim().replace(/\s+/g, " ") : "";
}

function groupDonorsByCityAndState(donors) {
  const groups = new Map();
  let hasUnmappedLocations = false;

  donors.forEach(donor => {
    const city = displayLocationPart(donor.city);
    const state = displayLocationPart(donor.state);
    const cityKey = normalizeLocationPart(city);
    const stateKey = normalizeLocationPart(state);

    if (!cityKey || !stateKey) {
      hasUnmappedLocations = true;
      return;
    }

    const key = JSON.stringify([cityKey, stateKey]);
    let group = groups.get(key);
    if (!group) {
      group = {
        cityName: city,
        state,
        count: 0,
        bloodGroups: new Set()
      };
      groups.set(key, group);
    }
    group.count += 1;
    group.bloodGroups.add(donor.bloodGroup);
  });

  return { groups: Array.from(groups.values()), hasUnmappedLocations };
}

class LifeLinkMapEngine {
  constructor() {
    this.mapInstance = null;
    this.markers = [];
    this.isLeafletActive = false;
    this.isGoogleMapsActive = false;
  }

  /**
   * Initializes the map inside the specified element ID
   */
  async init(mapElementId = "donor-map-div") {
    const el = document.getElementById(mapElementId);
    if (!el) return;

    // Check if Google Maps API key is configured
    if (LIFELINK_CONFIG.GOOGLE_MAPS_API_KEY && LIFELINK_CONFIG.GOOGLE_MAPS_API_KEY.trim() !== "") {
      this.initGoogleMaps(mapElementId);
      return;
    }

    // Default: Initialize Leaflet + OpenStreetMap (No API key needed, zero friction)
    if (typeof L !== "undefined") {
      await this.initLeaflet(mapElementId);
    } else {
      this.renderFallbackInterface(el);
    }
  }

  async initLeaflet(mapElementId) {
    try {
      if (this.mapInstance) {
        this.mapInstance.remove();
      }
      this.markers = [];

      // Center on India [20.5937, 78.9629]
      this.mapInstance = L.map(mapElementId, {
        zoomControl: true,
        scrollWheelZoom: false
      }).setView([20.5937, 78.9629], 5);

      // OpenStreetMap Tiles with warm healthcare palette styling
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors | LifeLink Privacy Map',
        maxZoom: 18
      }).addTo(this.mapInstance);

      this.isLeafletActive = true;
    } catch (e) {
      console.warn("Leaflet initialization failed, showing fallback:", e);
      const el = document.getElementById(mapElementId);
      if (el) this.renderFallbackInterface(el);
      return;
    }

    try {
      await this.plotDonorCityMarkers();
    } catch (error) {
      window.LifeLinkApp?.showDatabaseError(error);
    }
  }

  async plotDonorCityMarkers() {
    if (!this.mapInstance || !this.isLeafletActive) return;

    // Clear existing markers
    this.markers.forEach(m => this.mapInstance.removeLayer(m));
    this.markers = [];

    // Query active donors who have given public search consent
    const donors = await window.LifeLinkDB.getDonors({ onlyDiscoverable: true, availability: "Available" });

    const { groups, hasUnmappedLocations } = groupDonorsByCityAndState(donors);
    let hasUnavailableCoordinates = hasUnmappedLocations;

    groups.forEach(cityObj => {
      const coords = this.getCoordinatesForCity(cityObj.cityName, cityObj.state);
      if (!coords) {
        hasUnavailableCoordinates = true;
        return;
      }

      // Custom Wine-Colored HTML Marker Icon
      const customIcon = L.divIcon({
        className: 'custom-map-pin',
        html: `
            <div style="
              background: #64152F;
              color: #FFF;
              width: 38px;
              height: 38px;
              border-radius: 50%;
              display: flex;
              align-items: center;
              justify-content: center;
              font-weight: 800;
              font-size: 13px;
              box-shadow: 0 4px 12px rgba(61, 11, 29, 0.4);
              border: 2.5px solid #FFFCFA;
              cursor: pointer;
            ">
              ${cityObj.count}
            </div>
          `,
        iconSize: [38, 38],
        iconAnchor: [19, 19]
      });

      const bgList = Array.from(cityObj.bloodGroups).join(", ");
      const popupContent = document.createElement("div");
      popupContent.style.cssText = "font-family: 'Inter', sans-serif; padding: 4px; min-width: 180px;";
      const heading = document.createElement("h4");
      heading.textContent = `${cityObj.cityName}, ${cityObj.state}`;
      heading.style.cssText = "margin: 0 0 4px 0; color: #3D0B1D; font-size: 15px; font-weight: 700;";
      const count = document.createElement("p");
      count.textContent = `${cityObj.count} Available Donor${cityObj.count > 1 ? "s" : ""}`;
      count.style.cssText = "margin: 0 0 6px 0; color: #287A55; font-size: 12px; font-weight: 600;";
      const groups = document.createElement("p");
      groups.textContent = `Groups: ${bgList}`;
      groups.style.cssText = "margin: 0 0 10px 0; color: #777078; font-size: 11px;";
      const button = document.createElement("button");
      button.textContent = `View Donors in ${cityObj.cityName}, ${cityObj.state}`;
      button.style.cssText = "background: #64152F; color: #FFF; border: none; padding: 5px 12px; border-radius: 6px; font-size: 11px; font-weight: 600; cursor: pointer; width: 100%;";
      button.addEventListener("click", () => window.LifeLinkApp.filterByCity(cityObj.cityName, cityObj.state));
      popupContent.append(heading, count, groups, button);

      const marker = L.marker([coords.lat, coords.lng], {
        icon: customIcon,
        title: `${cityObj.cityName}, ${cityObj.state}`
      })
        .addTo(this.mapInstance)
        .bindPopup(popupContent);

      this.markers.push(marker);
    });

    this.updateCoordinateNotice(hasUnavailableCoordinates);
  }

  getCoordinatesForCity(cityName, stateName) {
    const geo = LIFELINK_CONFIG.GEO_DATA;
    const cityKey = normalizeLocationPart(cityName);
    const stateKey = normalizeLocationPart(stateName);
    if (!cityKey) return null;

    const coordinateFor = match => (
      Number.isFinite(match?.lat) && Number.isFinite(match?.lng)
        ? { lat: match.lat, lng: match.lng }
        : null
    );

    if (stateKey) {
      const stateEntry = Object.entries(geo)
        .find(([name]) => normalizeLocationPart(name) === stateKey);
      if (!stateEntry) return null;
      const match = stateEntry[1].find(city => normalizeLocationPart(city.name) === cityKey);
      return match ? coordinateFor(match) : null;
    }

    const matches = Object.values(geo)
      .flat()
      .filter(city => normalizeLocationPart(city.name) === cityKey);
    return matches.length === 1 ? coordinateFor(matches[0]) : null;
  }

  updateCoordinateNotice(hasUnavailableCoordinates, mapElementId = "donor-map-div") {
    const mapElement = document.getElementById(mapElementId);
    const container = mapElement?.closest(".map-view-container") || mapElement;
    if (!container) return;

    let notice = container.querySelector("[data-map-coordinate-notice]");
    if (!hasUnavailableCoordinates) {
      notice?.remove();
      return;
    }
    if (!notice) {
      notice = document.createElement("div");
      notice.dataset.mapCoordinateNotice = "true";
      notice.setAttribute("role", "status");
      notice.style.cssText = "position: absolute; left: 15px; bottom: 15px; z-index: 800; max-width: 340px; padding: 0.65rem 0.85rem; border-radius: 8px; background: rgba(255,255,255,0.96); color: #3D0B1D; box-shadow: 0 2px 8px rgba(0,0,0,0.18); font-size: 0.85rem;";
      container.appendChild(notice);
    }
    notice.textContent = "Some donor locations do not have known city-and-state coordinates. Use List View to search all discoverable donors.";
  }

  initGoogleMaps(mapElementId) {
    // Graceful Google Maps script injector if key is provided
    const apiKey = LIFELINK_CONFIG.GOOGLE_MAPS_API_KEY;
    if (!window.google || !window.google.maps) {
      const script = document.createElement("script");
      script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&callback=window.LifeLinkMap.onGoogleMapsLoaded`;
      script.async = true;
      script.defer = true;
      window.LifeLinkMap.onGoogleMapsLoaded = () => {
        this.buildGoogleMap(mapElementId).catch(error => window.LifeLinkApp?.showDatabaseError(error));
      };
      document.head.appendChild(script);
    } else {
      this.buildGoogleMap(mapElementId).catch(error => window.LifeLinkApp?.showDatabaseError(error));
    }
  }

  async buildGoogleMap(mapElementId) {
    const el = document.getElementById(mapElementId);
    if (!el || !window.google) return;

    this.mapInstance = new google.maps.Map(el, {
      center: { lat: 20.5937, lng: 78.9629 },
      zoom: 5,
      mapTypeControl: false,
      streetViewControl: false
    });
    this.isGoogleMapsActive = true;
    await this.plotGoogleDonorMarkers();
  }

  async plotGoogleDonorMarkers() {
    this.markers.forEach(marker => marker.setMap(null));
    this.markers = [];
    const donors = await window.LifeLinkDB.getDonors({ onlyDiscoverable: true, availability: "Available" });
    const { groups, hasUnmappedLocations } = groupDonorsByCityAndState(donors);
    let hasUnavailableCoordinates = hasUnmappedLocations;

    groups.forEach(group => {
      const coordinates = this.getCoordinatesForCity(group.cityName, group.state);
      if (!coordinates) {
        hasUnavailableCoordinates = true;
        return;
      }
      const marker = new google.maps.Marker({
        map: this.mapInstance,
        position: coordinates,
        label: String(group.count),
        title: `${group.cityName}, ${group.state}: ${group.count} available donors`
      });
      marker.addListener("click", () => window.LifeLinkApp.filterByCity(group.cityName, group.state));
      this.markers.push(marker);
    });
    this.updateCoordinateNotice(hasUnavailableCoordinates);
  }

  renderFallbackInterface(containerEl) {
    containerEl.innerHTML = `
      <div style="
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        height: 100%;
        background: #F8EDEF;
        padding: 2rem;
        text-align: center;
        color: #3D0B1D;
      ">
        <i class="fa-solid fa-map-location-dot" style="font-size: 3rem; color: #64152F; margin-bottom: 1rem;"></i>
        <h3 style="font-size: 1.3rem; margin-bottom: 0.5rem;">Interactive Geographic Directory</h3>
        <p style="max-width: 440px; font-size: 0.9rem; color: #777078; margin-bottom: 1.5rem;">
          To safeguard donor confidentiality, donor coordinates are aggregated at the city and locality level only.
        </p>
        <button class="btn btn-primary" onclick="window.LifeLinkApp.switchDonorView('list')">
          <i class="fa-solid fa-list"></i> Switch to Filterable List View
        </button>
      </div>
    `;
  }

  async refresh() {
    if (this.isLeafletActive && this.mapInstance) {
      await new Promise(resolve => setTimeout(resolve, 200));
      this.mapInstance.invalidateSize();
      await this.plotDonorCityMarkers();
    } else if (this.isGoogleMapsActive && this.mapInstance) {
      await this.plotGoogleDonorMarkers();
    }
  }
}

// Global Map Singleton
window.LifeLinkMap = new LifeLinkMapEngine();

export { LifeLinkMapEngine, groupDonorsByCityAndState };
