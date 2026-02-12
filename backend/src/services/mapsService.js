const axios = require('axios');
const { mapsConfig, placeTypes, buildMapsUrl, isMapsConfigured } = require('../config/maps');
const logger = require('../utils/logger');

class MapsService {
  constructor() {
    this.isConfigured = isMapsConfigured();
    if (!this.isConfigured) {
      logger.warn('Google Maps API key not configured. Navigation features will be limited.');
    }
  }

  /**
   * Geocode address to coordinates
   */
  async geocodeAddress(address) {
    if (!this.isConfigured) {
      throw new Error('Maps service not configured');
    }

    try {
      const url = buildMapsUrl('geocoding', {
        address,
        language: mapsConfig.defaultSettings.language,
      });

      const response = await axios.get(url);
      
      if (response.data.status !== 'OK') {
        throw new Error(`Geocoding failed: ${response.data.status}`);
      }

      const result = response.data.results[0];
      return {
        latitude: result.geometry.location.lat,
        longitude: result.geometry.location.lng,
        formattedAddress: result.formatted_address,
        placeId: result.place_id,
        components: this.parseAddressComponents(result.address_components),
      };
    } catch (error) {
      logger.error('Geocoding error:', error);
      throw error;
    }
  }

  /**
   * Reverse geocode coordinates to address
   */
  async reverseGeocode(latitude, longitude) {
    if (!this.isConfigured) {
      throw new Error('Maps service not configured');
    }

    try {
      const url = buildMapsUrl('geocoding', {
        latlng: `${latitude},${longitude}`,
        language: mapsConfig.defaultSettings.language,
      });

      const response = await axios.get(url);
      
      if (response.data.status !== 'OK') {
        throw new Error(`Reverse geocoding failed: ${response.data.status}`);
      }

      const result = response.data.results[0];
      return {
        address: result.formatted_address,
        placeId: result.place_id,
        components: this.parseAddressComponents(result.address_components),
      };
    } catch (error) {
      logger.error('Reverse geocoding error:', error);
      throw error;
    }
  }

  /**
   * Search for places
   */
  async searchPlaces(query, location = null, radius = 5000) {
    if (!this.isConfigured) {
      throw new Error('Maps service not configured');
    }

    try {
      const params = {
        input: query,
        inputtype: 'textquery',
        fields: 'place_id,name,formatted_address,geometry,types,rating,opening_hours,photos',
        language: mapsConfig.defaultSettings.language,
      };

      if (location) {
        params.locationbias = `circle:${radius}@${location.latitude},${location.longitude}`;
      }

      const url = `${mapsConfig.baseUrls.places}/findplacefromtext/json?${new URLSearchParams({
        ...params,
        key: mapsConfig.apiKey,
      })}`;

      const response = await axios.get(url);
      
      if (response.data.status !== 'OK' && response.data.status !== 'ZERO_RESULTS') {
        throw new Error(`Place search failed: ${response.data.status}`);
      }

      return {
        places: (response.data.candidates || []).map(this.formatPlace),
      };
    } catch (error) {
      logger.error('Place search error:', error);
      throw error;
    }
  }

  /**
   * Calculate route between points
   */
  async calculateRoute(origin, destination, preferences = {}) {
    if (!this.isConfigured) {
      throw new Error('Maps service not configured');
    }

    try {
      const params = {
        origin: `${origin.lat},${origin.lng}`,
        destination: `${destination.lat},${destination.lng}`,
        mode: 'driving',
        alternatives: true,
        units: mapsConfig.defaultSettings.units,
        language: mapsConfig.defaultSettings.language,
        departure_time: 'now',
      };

      // Add route preferences
      const avoid = [];
      if (preferences.avoidTolls) avoid.push('tolls');
      if (preferences.avoidHighways) avoid.push('highways');
      if (preferences.avoidFerries) avoid.push('ferries');
      if (avoid.length > 0) {
        params.avoid = avoid.join('|');
      }

      // Add waypoints if provided
      if (preferences.waypoints && preferences.waypoints.length > 0) {
        params.waypoints = preferences.waypoints
          .map(wp => `${wp.lat},${wp.lng}`)
          .join('|');
      }

      const url = buildMapsUrl('directions', params);
      const response = await axios.get(url);
      
      if (response.data.status !== 'OK') {
        throw new Error(`Route calculation failed: ${response.data.status}`);
      }

      const routes = response.data.routes.map(route => this.formatRoute(route));
      
      return {
        route: routes[0],
        alternativeRoutes: routes.slice(1),
      };
    } catch (error) {
      logger.error('Route calculation error:', error);
      throw error;
    }
  }

  /**
   * Get turn-by-turn directions
   */
  async getDirections(origin, destination, preferences = {}) {
    const result = await this.calculateRoute(origin, destination, preferences);
    return {
      steps: result.route.steps,
      polyline: result.route.polyline,
      distance: result.route.distance,
      duration: result.route.duration,
    };
  }

  /**
   * Get traffic data for a location
   */
  async getTrafficData(location, radius = 5000) {
    // Note: Real-time traffic requires Traffic Layer or Directions API with traffic model
    // This is a simplified implementation
    if (!this.isConfigured) {
      throw new Error('Maps service not configured');
    }

    try {
      // Use Distance Matrix API to get current traffic conditions
      const destinations = this.generatePointsAroundLocation(location, radius, 4);
      const params = {
        origins: `${location.latitude},${location.longitude}`,
        destinations: destinations.map(d => `${d.lat},${d.lng}`).join('|'),
        mode: 'driving',
        departure_time: 'now',
        traffic_model: 'best_guess',
      };

      const url = buildMapsUrl('distanceMatrix', params);
      const response = await axios.get(url);

      if (response.data.status !== 'OK') {
        throw new Error(`Traffic data fetch failed: ${response.data.status}`);
      }

      // Analyze traffic conditions
      const elements = response.data.rows[0]?.elements || [];
      const delays = elements.map(el => {
        if (el.duration_in_traffic && el.duration) {
          return (el.duration_in_traffic.value - el.duration.value) / el.duration.value;
        }
        return 0;
      });

      const avgDelay = delays.reduce((a, b) => a + b, 0) / delays.length;
      
      let congestionLevel = 'light';
      if (avgDelay > 0.3) congestionLevel = 'heavy';
      else if (avgDelay > 0.15) congestionLevel = 'moderate';

      return {
        conditions: congestionLevel,
        incidents: [], // Would need additional API for incident data
        congestionLevel,
        delayFactor: avgDelay,
      };
    } catch (error) {
      logger.error('Traffic data error:', error);
      throw error;
    }
  }

  /**
   * Find nearby POIs
   */
  async findNearbyPOI(location, type, radius = 5000) {
    if (!this.isConfigured) {
      throw new Error('Maps service not configured');
    }

    try {
      // Map general type to Google Places types
      const types = placeTypes[type] || [type];

      const params = {
        location: `${location.latitude},${location.longitude}`,
        radius,
        type: types[0], // Primary type
        language: mapsConfig.defaultSettings.language,
      };

      const url = `${mapsConfig.baseUrls.places}/nearbysearch/json?${new URLSearchParams({
        ...params,
        key: mapsConfig.apiKey,
      })}`;

      const response = await axios.get(url);
      
      if (response.data.status !== 'OK' && response.data.status !== 'ZERO_RESULTS') {
        throw new Error(`Nearby search failed: ${response.data.status}`);
      }

      return {
        places: (response.data.results || []).map(this.formatPlace),
      };
    } catch (error) {
      logger.error('Nearby POI search error:', error);
      throw error;
    }
  }

  /**
   * Parse address components
   */
  parseAddressComponents(components) {
    const result = {};
    components.forEach(component => {
      if (component.types.includes('street_number')) {
        result.streetNumber = component.long_name;
      }
      if (component.types.includes('route')) {
        result.street = component.long_name;
      }
      if (component.types.includes('locality')) {
        result.city = component.long_name;
      }
      if (component.types.includes('administrative_area_level_1')) {
        result.state = component.short_name;
      }
      if (component.types.includes('country')) {
        result.country = component.long_name;
        result.countryCode = component.short_name;
      }
      if (component.types.includes('postal_code')) {
        result.postalCode = component.long_name;
      }
    });
    return result;
  }

  /**
   * Format place data
   */
  formatPlace(place) {
    return {
      placeId: place.place_id,
      name: place.name,
      address: place.formatted_address || place.vicinity,
      location: place.geometry?.location ? {
        latitude: place.geometry.location.lat,
        longitude: place.geometry.location.lng,
      } : null,
      types: place.types,
      rating: place.rating,
      totalRatings: place.user_ratings_total,
      isOpen: place.opening_hours?.open_now,
      photos: place.photos?.map(p => ({
        reference: p.photo_reference,
        width: p.width,
        height: p.height,
      })),
    };
  }

  /**
   * Format route data
   */
  formatRoute(route) {
    const leg = route.legs[0];
    return {
      polyline: route.overview_polyline.points,
      distance: leg.distance.value, // meters
      duration: leg.duration_in_traffic?.value || leg.duration.value, // seconds
      distanceText: leg.distance.text,
      durationText: leg.duration_in_traffic?.text || leg.duration.text,
      startAddress: leg.start_address,
      endAddress: leg.end_address,
      steps: leg.steps.map(step => ({
        instruction: step.html_instructions.replace(/<[^>]*>/g, ''), // Remove HTML tags
        distance: step.distance.value,
        duration: step.duration.value,
        maneuver: step.maneuver,
        location: {
          latitude: step.end_location.lat,
          longitude: step.end_location.lng,
        },
        polyline: step.polyline.points,
      })),
      warnings: route.warnings,
      summary: route.summary,
    };
  }

  /**
   * Generate points around a location for traffic sampling
   */
  generatePointsAroundLocation(location, radius, count) {
    const points = [];
    const angleStep = (2 * Math.PI) / count;
    
    for (let i = 0; i < count; i++) {
      const angle = angleStep * i;
      // Simple approximation for small distances
      const latOffset = (radius / 111000) * Math.cos(angle);
      const lngOffset = (radius / (111000 * Math.cos(location.latitude * Math.PI / 180))) * Math.sin(angle);
      
      points.push({
        lat: location.latitude + latOffset,
        lng: location.longitude + lngOffset,
      });
    }
    
    return points;
  }
}

// Export singleton instance
module.exports = new MapsService();
