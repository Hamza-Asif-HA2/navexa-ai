import apiClient, { ApiResponse } from './apiClient';

interface CalculateRoutePayload {
  origin: string;
  destination: string;
  waypoints?: string[];
  avoidTolls?: boolean;
  avoidHighways?: boolean;
}

interface RouteResponse {
  distance: string;
  duration: string;
  polyline: string;
  steps: Array<{
    instruction: string;
    distance: string;
    duration: string;
    maneuver?: string;
  }>;
  trafficCondition?: 'light' | 'moderate' | 'heavy';
}

interface PlaceResult {
  placeId: string;
  name: string;
  address: string;
  location: { latitude: number; longitude: number };
  types: string[];
  rating?: number;
  openNow?: boolean;
}

interface SearchPlacesPayload {
  query: string;
  latitude?: number;
  longitude?: number;
  radius?: number;
  type?: string;
}

interface StartSessionPayload {
  origin: { latitude: number; longitude: number };
  destination: { latitude: number; longitude: number };
  route: any;
}

export const navigationApi = {
  geocode: (address: string) => 
    apiClient.post<ApiResponse<{ location: { latitude: number; longitude: number }; formattedAddress: string }>>('/navigation/geocode', { address }),

  reverseGeocode: (latitude: number, longitude: number) => 
    apiClient.post<ApiResponse<{ address: string; placeId: string }>>('/navigation/reverse-geocode', { latitude, longitude }),

  searchPlaces: (payload: SearchPlacesPayload) => 
    apiClient.post<ApiResponse<{ results: PlaceResult[] }>>('/navigation/search-places', payload),

  calculateRoute: (payload: CalculateRoutePayload) => 
    apiClient.post<ApiResponse<RouteResponse>>('/navigation/calculate-route', payload),

  startSession: (payload: StartSessionPayload) => 
    apiClient.post<ApiResponse<{ sessionId: string }>>('/navigation/start-session', payload),

  getSession: (sessionId: string) => 
    apiClient.get<ApiResponse<{ session: any }>>(`/navigation/session/${sessionId}`),

  updateLocation: (sessionId: string, location: { latitude: number; longitude: number }) => 
    apiClient.put<ApiResponse>(`/navigation/session/${sessionId}/location`, location),

  reroute: (sessionId: string) => 
    apiClient.post<ApiResponse<RouteResponse>>(`/navigation/session/${sessionId}/reroute`),

  endSession: (sessionId: string) => 
    apiClient.delete<ApiResponse>(`/navigation/session/${sessionId}`),

  getTraffic: (bounds: { north: number; south: number; east: number; west: number }) => 
    apiClient.get<ApiResponse<{ traffic: any }>>('/navigation/traffic', { params: bounds }),

  getNearby: (latitude: number, longitude: number, type?: string, radius?: number) => 
    apiClient.get<ApiResponse<{ places: PlaceResult[] }>>('/navigation/nearby', { 
      params: { latitude, longitude, type, radius } 
    }),
};
