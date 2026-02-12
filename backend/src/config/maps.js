const { environment } = require('./environment');

// Google Maps Platform configuration
const mapsConfig = {
  apiKey: environment.googleMapsApiKey,
  baseUrls: {
    geocoding: 'https://maps.googleapis.com/maps/api/geocode/json',
    directions: 'https://maps.googleapis.com/maps/api/directions/json',
    places: 'https://maps.googleapis.com/maps/api/place',
    distanceMatrix: 'https://maps.googleapis.com/maps/api/distancematrix/json',
    roads: 'https://roads.googleapis.com/v1',
  },
  defaultSettings: {
    language: 'en',
    units: 'metric', // or 'imperial'
    region: 'us',
  },
};

// Place types for nearby search
const placeTypes = {
  food: ['restaurant', 'cafe', 'bakery', 'meal_delivery', 'meal_takeaway'],
  fuel: ['gas_station', 'electric_vehicle_charging_station'],
  parking: ['parking'],
  lodging: ['hotel', 'motel', 'lodging'],
  shopping: ['shopping_mall', 'store', 'supermarket', 'convenience_store'],
  entertainment: ['movie_theater', 'amusement_park', 'tourist_attraction'],
  services: ['atm', 'bank', 'hospital', 'pharmacy', 'police', 'car_repair'],
};

// Check if Google Maps is configured
const isMapsConfigured = () => {
  return !!mapsConfig.apiKey;
};

// Build Google Maps API URL with key
const buildMapsUrl = (endpoint, params = {}) => {
  const url = new URL(mapsConfig.baseUrls[endpoint] || endpoint);
  Object.entries({ ...params, key: mapsConfig.apiKey }).forEach(([key, value]) => {
    if (value !== undefined && value !== null) {
      url.searchParams.append(key, value);
    }
  });
  return url.toString();
};

module.exports = {
  mapsConfig,
  placeTypes,
  isMapsConfigured,
  buildMapsUrl,
};
