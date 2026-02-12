import { create } from 'zustand';
import { navigationApi } from '../services/api/navigationApi';

export interface Location {
  latitude: number;
  longitude: number;
  address?: string;
}

export interface RouteStep {
  instruction: string;
  distance: string;
  duration: string;
  maneuver?: string;
}

export interface Route {
  origin: Location;
  destination: Location;
  distance: string;
  duration: string;
  polyline: string;
  steps: RouteStep[];
  trafficCondition?: 'light' | 'moderate' | 'heavy';
}

export interface NavigationState {
  currentLocation: Location | null;
  destination: Location | null;
  route: Route | null;
  sessionId: string | null;
  isNavigating: boolean;
  currentStepIndex: number;
  isLoading: boolean;
  error: string | null;

  // Actions
  setCurrentLocation: (location: Location) => void;
  setDestination: (destination: Location | null) => void;
  calculateRoute: (origin: Location, destination: Location) => Promise<Route>;
  startNavigation: (route: Route) => Promise<void>;
  updateProgress: (stepIndex: number) => void;
  endNavigation: () => Promise<void>;
  searchPlaces: (query: string, location?: Location) => Promise<any[]>;
  clearError: () => void;
}

export const useNavigationStore = create<NavigationState>((set, get) => ({
  currentLocation: null,
  destination: null,
  route: null,
  sessionId: null,
  isNavigating: false,
  currentStepIndex: 0,
  isLoading: false,
  error: null,

  setCurrentLocation: (location: Location) => {
    set({ currentLocation: location });
  },

  setDestination: (destination: Location | null) => {
    set({ destination });
  },

  calculateRoute: async (origin: Location, destination: Location) => {
    set({ isLoading: true, error: null });

    try {
      const response = await navigationApi.calculateRoute({
        origin: `${origin.latitude},${origin.longitude}`,
        destination: `${destination.latitude},${destination.longitude}`,
      });

      const route: Route = {
        origin,
        destination,
        distance: response.data.distance,
        duration: response.data.duration,
        polyline: response.data.polyline,
        steps: response.data.steps,
        trafficCondition: response.data.trafficCondition,
      };

      set({ route, isLoading: false });
      return route;
    } catch (error: any) {
      set({
        isLoading: false,
        error: error.response?.data?.message || 'Failed to calculate route',
      });
      throw error;
    }
  },

  startNavigation: async (route: Route) => {
    set({ isLoading: true, error: null });

    try {
      const response = await navigationApi.startSession({
        origin: route.origin,
        destination: route.destination,
        route,
      });

      set({
        sessionId: response.data.sessionId,
        route,
        isNavigating: true,
        currentStepIndex: 0,
        isLoading: false,
      });
    } catch (error: any) {
      set({
        isLoading: false,
        error: error.response?.data?.message || 'Failed to start navigation',
      });
      throw error;
    }
  },

  updateProgress: (stepIndex: number) => {
    set({ currentStepIndex: stepIndex });
  },

  endNavigation: async () => {
    const { sessionId } = get();
    
    if (sessionId) {
      try {
        await navigationApi.endSession(sessionId);
      } catch (error) {
        console.error('Failed to end navigation session:', error);
      }
    }

    set({
      sessionId: null,
      route: null,
      destination: null,
      isNavigating: false,
      currentStepIndex: 0,
    });
  },

  searchPlaces: async (query: string, location?: Location) => {
    set({ isLoading: true, error: null });

    try {
      const params: any = { query };
      if (location) {
        params.latitude = location.latitude;
        params.longitude = location.longitude;
      }

      const response = await navigationApi.searchPlaces(params);
      set({ isLoading: false });
      return response.data.results;
    } catch (error: any) {
      set({
        isLoading: false,
        error: error.response?.data?.message || 'Failed to search places',
      });
      throw error;
    }
  },

  clearError: () => {
    set({ error: null });
  },
}));
