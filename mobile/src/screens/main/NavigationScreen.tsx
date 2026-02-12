import React, { useEffect, useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Dimensions,
  ActivityIndicator,
  Alert,
  Platform,
  PermissionsAndroid,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import MapView, { Marker, Polyline, PROVIDER_GOOGLE } from 'react-native-maps';
import Geolocation from 'react-native-geolocation-service';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import LinearGradient from 'react-native-linear-gradient';

import { useNavigationStore, Location, Route } from '../../store/navigationStore';

const { width, height } = Dimensions.get('window');

const NavigationScreen: React.FC = () => {
  const mapRef = useRef<MapView>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [showSearch, setShowSearch] = useState(false);

  const {
    currentLocation,
    destination,
    route,
    isNavigating,
    currentStepIndex,
    isLoading,
    error,
    setCurrentLocation,
    setDestination,
    calculateRoute,
    startNavigation,
    endNavigation,
    searchPlaces,
    clearError,
  } = useNavigationStore();

  // Request location permission and get current location
  useEffect(() => {
    const requestLocationPermission = async () => {
      if (Platform.OS === 'android') {
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
          {
            title: 'Location Permission',
            message: 'NavexaAI needs access to your location for navigation',
            buttonPositive: 'OK',
            buttonNegative: 'Cancel',
          }
        );
        if (granted !== PermissionsAndroid.RESULTS.GRANTED) {
          Alert.alert('Permission Denied', 'Location permission is required for navigation');
          return;
        }
      }

      getCurrentLocation();
    };

    requestLocationPermission();
  }, []);

  const getCurrentLocation = () => {
    Geolocation.getCurrentPosition(
      (position) => {
        const location: Location = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        };
        setCurrentLocation(location);
        
        // Center map on current location
        mapRef.current?.animateToRegion({
          ...location,
          latitudeDelta: 0.01,
          longitudeDelta: 0.01,
        });
      },
      (error) => {
        console.error('Location error:', error);
        Alert.alert('Error', 'Could not get current location');
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 10000 }
    );
  };

  const handleSearch = async () => {
    if (searchQuery.trim().length < 2) return;

    try {
      const results = await searchPlaces(searchQuery, currentLocation || undefined);
      setSearchResults(results);
    } catch (err) {
      console.error('Search error:', err);
    }
  };

  const handleSelectPlace = async (place: any) => {
    const dest: Location = {
      latitude: place.location.latitude,
      longitude: place.location.longitude,
      address: place.address,
    };
    
    setDestination(dest);
    setShowSearch(false);
    setSearchQuery('');
    setSearchResults([]);

    // Calculate route
    if (currentLocation) {
      try {
        const calculatedRoute = await calculateRoute(currentLocation, dest);
        
        // Fit map to show entire route
        if (mapRef.current) {
          mapRef.current.fitToCoordinates(
            [
              { latitude: currentLocation.latitude, longitude: currentLocation.longitude },
              { latitude: dest.latitude, longitude: dest.longitude },
            ],
            {
              edgePadding: { top: 100, right: 50, bottom: 200, left: 50 },
              animated: true,
            }
          );
        }
      } catch (err) {
        Alert.alert('Error', 'Could not calculate route');
      }
    }
  };

  const handleStartNavigation = async () => {
    if (route) {
      try {
        await startNavigation(route);
      } catch (err) {
        Alert.alert('Error', 'Could not start navigation');
      }
    }
  };

  const handleEndNavigation = async () => {
    await endNavigation();
    setDestination(null);
  };

  const getCurrentInstruction = () => {
    if (route && route.steps && route.steps[currentStepIndex]) {
      return route.steps[currentStepIndex];
    }
    return null;
  };

  const decodePolyline = (encoded: string) => {
    // Simple polyline decoder
    const points: { latitude: number; longitude: number }[] = [];
    let index = 0, lat = 0, lng = 0;

    while (index < encoded.length) {
      let shift = 0, result = 0, byte;
      
      do {
        byte = encoded.charCodeAt(index++) - 63;
        result |= (byte & 0x1f) << shift;
        shift += 5;
      } while (byte >= 0x20);
      
      const dlat = result & 1 ? ~(result >> 1) : result >> 1;
      lat += dlat;
      
      shift = 0;
      result = 0;
      
      do {
        byte = encoded.charCodeAt(index++) - 63;
        result |= (byte & 0x1f) << shift;
        shift += 5;
      } while (byte >= 0x20);
      
      const dlng = result & 1 ? ~(result >> 1) : result >> 1;
      lng += dlng;
      
      points.push({ latitude: lat / 1e5, longitude: lng / 1e5 });
    }

    return points;
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Map */}
      <MapView
        ref={mapRef}
        style={styles.map}
        provider={PROVIDER_GOOGLE}
        initialRegion={{
          latitude: currentLocation?.latitude || 37.78825,
          longitude: currentLocation?.longitude || -122.4324,
          latitudeDelta: 0.0922,
          longitudeDelta: 0.0421,
        }}
        showsUserLocation
        showsMyLocationButton={false}
        showsCompass={false}
        customMapStyle={darkMapStyle}
      >
        {/* Destination Marker */}
        {destination && (
          <Marker
            coordinate={{
              latitude: destination.latitude,
              longitude: destination.longitude,
            }}
            title="Destination"
            description={destination.address}
          >
            <View style={styles.markerContainer}>
              <Icon name="map-marker" size={40} color="#4F9DFF" />
            </View>
          </Marker>
        )}

        {/* Route Polyline */}
        {route && route.polyline && (
          <Polyline
            coordinates={decodePolyline(route.polyline)}
            strokeColor="#4F9DFF"
            strokeWidth={5}
          />
        )}
      </MapView>

      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <TouchableOpacity
          style={styles.searchBar}
          onPress={() => setShowSearch(true)}
        >
          <Icon name="magnify" size={24} color="#8B8BA7" />
          <Text style={styles.searchPlaceholder}>
            {destination?.address || 'Where to?'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Search Modal */}
      {showSearch && (
        <View style={styles.searchModal}>
          <View style={styles.searchHeader}>
            <TouchableOpacity onPress={() => setShowSearch(false)}>
              <Icon name="arrow-left" size={24} color="#FFFFFF" />
            </TouchableOpacity>
            <TextInput
              style={styles.searchInput}
              placeholder="Search destination..."
              placeholderTextColor="#8B8BA7"
              value={searchQuery}
              onChangeText={setSearchQuery}
              onSubmitEditing={handleSearch}
              autoFocus
            />
          </View>
          
          {isLoading && (
            <ActivityIndicator color="#4F9DFF" style={styles.loader} />
          )}
          
          {searchResults.map((place, index) => (
            <TouchableOpacity
              key={index}
              style={styles.searchResult}
              onPress={() => handleSelectPlace(place)}
            >
              <Icon name="map-marker" size={20} color="#4F9DFF" />
              <View style={styles.resultText}>
                <Text style={styles.resultName}>{place.name}</Text>
                <Text style={styles.resultAddress}>{place.address}</Text>
              </View>
            </TouchableOpacity>
          ))}
        </View>
      )}

      {/* Navigation Info Panel */}
      {route && !isNavigating && (
        <View style={styles.routePanel}>
          <View style={styles.routeInfo}>
            <View style={styles.routeDetail}>
              <Icon name="clock-outline" size={20} color="#8B8BA7" />
              <Text style={styles.routeText}>{route.duration}</Text>
            </View>
            <View style={styles.routeDetail}>
              <Icon name="map-marker-distance" size={20} color="#8B8BA7" />
              <Text style={styles.routeText}>{route.distance}</Text>
            </View>
          </View>
          <TouchableOpacity onPress={handleStartNavigation}>
            <LinearGradient
              colors={['#4F9DFF', '#6366F1']}
              style={styles.startButton}
            >
              <Icon name="navigation" size={24} color="#FFFFFF" />
              <Text style={styles.startButtonText}>Start</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>
      )}

      {/* Active Navigation Panel */}
      {isNavigating && (
        <View style={styles.navigationPanel}>
          {getCurrentInstruction() && (
            <>
              <View style={styles.instructionContainer}>
                <Icon
                  name={getManeuverIcon(getCurrentInstruction()?.maneuver)}
                  size={40}
                  color="#4F9DFF"
                />
                <View style={styles.instructionText}>
                  <Text style={styles.instruction}>
                    {getCurrentInstruction()?.instruction}
                  </Text>
                  <Text style={styles.instructionDistance}>
                    {getCurrentInstruction()?.distance}
                  </Text>
                </View>
              </View>
              <View style={styles.navControls}>
                <TouchableOpacity
                  style={styles.endButton}
                  onPress={handleEndNavigation}
                >
                  <Icon name="close" size={24} color="#FF4757" />
                  <Text style={styles.endButtonText}>End</Text>
                </TouchableOpacity>
              </View>
            </>
          )}
        </View>
      )}

      {/* My Location Button */}
      <TouchableOpacity
        style={styles.myLocationButton}
        onPress={getCurrentLocation}
      >
        <Icon name="crosshairs-gps" size={24} color="#4F9DFF" />
      </TouchableOpacity>
    </SafeAreaView>
  );
};

const getManeuverIcon = (maneuver?: string) => {
  switch (maneuver) {
    case 'turn-left':
      return 'arrow-left';
    case 'turn-right':
      return 'arrow-right';
    case 'turn-slight-left':
      return 'arrow-top-left';
    case 'turn-slight-right':
      return 'arrow-top-right';
    case 'uturn-left':
    case 'uturn-right':
      return 'arrow-u-left-bottom';
    case 'ramp-left':
    case 'ramp-right':
      return 'arrow-collapse-up';
    case 'merge':
      return 'merge';
    case 'roundabout-left':
    case 'roundabout-right':
      return 'rotate-right';
    default:
      return 'arrow-up';
  }
};

// Dark map style
const darkMapStyle = [
  { elementType: 'geometry', stylers: [{ color: '#242f3e' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#242f3e' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#746855' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#38414e' }] },
  { featureType: 'road', elementType: 'geometry.stroke', stylers: [{ color: '#212a37' }] },
  { featureType: 'road', elementType: 'labels.text.fill', stylers: [{ color: '#9ca5b3' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#17263c' }] },
];

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1A1A2E',
  },
  map: {
    ...StyleSheet.absoluteFillObject,
  },
  searchContainer: {
    position: 'absolute',
    top: 60,
    left: 20,
    right: 20,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2D2D44',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  searchPlaceholder: {
    color: '#8B8BA7',
    fontSize: 16,
    marginLeft: 12,
    flex: 1,
  },
  searchModal: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#1A1A2E',
    paddingTop: 60,
  },
  searchHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#2D2D44',
  },
  searchInput: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 16,
    marginLeft: 12,
    paddingVertical: 8,
  },
  loader: {
    marginTop: 20,
  },
  searchResult: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#2D2D44',
  },
  resultText: {
    marginLeft: 12,
    flex: 1,
  },
  resultName: {
    color: '#FFFFFF',
    fontSize: 16,
  },
  resultAddress: {
    color: '#8B8BA7',
    fontSize: 14,
    marginTop: 2,
  },
  markerContainer: {
    alignItems: 'center',
  },
  routePanel: {
    position: 'absolute',
    bottom: 100,
    left: 20,
    right: 20,
    backgroundColor: '#2D2D44',
    borderRadius: 16,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  routeInfo: {
    flexDirection: 'row',
    gap: 20,
  },
  routeDetail: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  routeText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  startButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    gap: 8,
  },
  startButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  navigationPanel: {
    position: 'absolute',
    bottom: 100,
    left: 20,
    right: 20,
    backgroundColor: '#2D2D44',
    borderRadius: 16,
    padding: 16,
  },
  instructionContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  instructionText: {
    marginLeft: 16,
    flex: 1,
  },
  instruction: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '600',
  },
  instructionDistance: {
    color: '#8B8BA7',
    fontSize: 14,
    marginTop: 4,
  },
  navControls: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  endButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: 'rgba(255, 71, 87, 0.1)',
    gap: 8,
  },
  endButtonText: {
    color: '#FF4757',
    fontSize: 14,
    fontWeight: '600',
  },
  myLocationButton: {
    position: 'absolute',
    right: 20,
    bottom: 220,
    width: 50,
    height: 50,
    backgroundColor: '#2D2D44',
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
});

export default NavigationScreen;
