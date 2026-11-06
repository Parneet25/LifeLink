/**
 * LIFELINK — MAP INTEGRATION MODULE (LEAFLET & GOOGLE MAPS DUAL ENGINE)
 * BTech CSE326 Academic Capstone Project
 * Privacy-safe mapping: groups discoverable donors at City level only.
 * No exact addresses are ever geocoded or displayed.
 */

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
  init(mapElementId = "donor-map-div") {
    const el = document.getElementById(mapElementId);
    if (!el) return;

    // Check if Google Maps API key is configured
    if (LIFELINK_CONFIG.GOOGLE_MAPS_API_KEY && LIFELINK_CONFIG.GOOGLE_MAPS_API_KEY.trim() !== "") {
      this.initGoogleMaps(mapElementId);
      return;
    }

    // Default: Initialize Leaflet + OpenStreetMap (No API key needed, zero friction)
    if (typeof L !== "undefined") {
      this.initLeaflet(mapElementId);
    } else {
      this.renderFallbackInterface(el);
    }
  }

  initLeaflet(mapElementId) {
    try {
      if (this.mapInstance) {
        this.mapInstance.remove();
      }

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
      this.plotDonorCityMarkers();
    } catch (e) {
      console.warn("Leaflet initialization failed, showing fallback:", e);
      const el = document.getElementById(mapElementId);
      if (el) this.renderFallbackInterface(el);
    }
  }

  plotDonorCityMarkers() {
    if (!this.mapInstance || !this.isLeafletActive) return;

    // Clear existing markers
    this.markers.forEach(m => this.mapInstance.removeLayer(m));
    this.markers = [];

    // Query active donors who have given public search consent
    const donors = window.LifeLinkDB.getDonors({ onlyDiscoverable: true, availability: "Available" });

    // Aggregate donors by City to protect individual donor privacy
    const cityMap = {};

    donors.forEach(donor => {
      const cityKey = donor.city.toLowerCase().trim();
      if (!cityMap[cityKey]) {
        cityMap[cityKey] = {
          cityName: donor.city,
          state: donor.state,
          count: 0,
          bloodGroups: new Set(),
          lat: null,
          lng: null
        };
      }
      cityMap[cityKey].count += 1;
      cityMap[cityKey].bloodGroups.add(donor.bloodGroup);
    });

    // Resolve city coordinates from GEO_DATA
    Object.keys(cityMap).forEach(key => {
      const cityObj = cityMap[key];
      const coords = this.getCoordinatesForCity(cityObj.cityName, cityObj.state);
      if (coords) {
        cityObj.lat = coords.lat;
        cityObj.lng = coords.lng;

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
        const popupContent = `
          <div style="font-family: 'Inter', sans-serif; padding: 4px; min-width: 180px;">
            <h4 style="margin: 0 0 4px 0; color: #3D0B1D; font-size: 15px; font-weight: 700;">
              ${cityObj.cityName}, ${cityObj.state}
            </h4>
            <p style="margin: 0 0 6px 0; color: #287A55; font-size: 12px; font-weight: 600;">
              <i class="fa-solid fa-circle-check"></i> ${cityObj.count} Available Donor${cityObj.count > 1 ? 's' : ''}
            </p>
            <p style="margin: 0 0 10px 0; color: #777078; font-size: 11px;">
              <strong>Groups:</strong> ${bgList}
            </p>
            <button onclick="window.LifeLinkApp.filterByCity('${cityObj.cityName}')" 
                    style="
                      background: #64152F;
                      color: #FFF;
                      border: none;
                      padding: 5px 12px;
                      border-radius: 6px;
                      font-size: 11px;
                      font-weight: 600;
                      cursor: pointer;
                      width: 100%;
                    ">
              View Donors in ${cityObj.cityName}
            </button>
          </div>
        `;

        const marker = L.marker([cityObj.lat, cityObj.lng], { icon: customIcon })
          .addTo(this.mapInstance)
          .bindPopup(popupContent);

        this.markers.push(marker);
      }
    });
  }

  getCoordinatesForCity(cityName, stateName) {
    const geo = LIFELINK_CONFIG.GEO_DATA;
    // Check in specific state first
    if (stateName && geo[stateName]) {
      const match = geo[stateName].find(c => c.name.toLowerCase() === cityName.toLowerCase());
      if (match) return { lat: match.lat, lng: match.lng };
    }

    // Search across all states
    for (const st in geo) {
      const match = geo[st].find(c => c.name.toLowerCase() === cityName.toLowerCase());
      if (match) return { lat: match.lat, lng: match.lng };
    }

    // Fallback coordinates for India
    return { lat: 20.5937, lng: 78.9629 };
  }

  initGoogleMaps(mapElementId) {
    // Graceful Google Maps script injector if key is provided
    const apiKey = LIFELINK_CONFIG.GOOGLE_MAPS_API_KEY;
    if (!window.google || !window.google.maps) {
      const script = document.createElement("script");
      script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&callback=window.LifeLinkMap.onGoogleMapsLoaded`;
      script.async = true;
      script.defer = true;
      window.LifeLinkMap.onGoogleMapsLoaded = () => this.buildGoogleMap(mapElementId);
      document.head.appendChild(script);
    } else {
      this.buildGoogleMap(mapElementId);
    }
  }

  buildGoogleMap(mapElementId) {
    const el = document.getElementById(mapElementId);
    if (!el || !window.google) return;

    this.mapInstance = new google.maps.Map(el, {
      center: { lat: 20.5937, lng: 78.9629 },
      zoom: 5,
      mapTypeControl: false,
      streetViewControl: false
    });
    this.isGoogleMapsActive = true;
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

  refresh() {
    if (this.isLeafletActive && this.mapInstance) {
      setTimeout(() => {
        this.mapInstance.invalidateSize();
        this.plotDonorCityMarkers();
      }, 200);
    }
  }
}

// Global Map Singleton
window.LifeLinkMap = new LifeLinkMapEngine();
