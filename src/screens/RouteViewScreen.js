import React from "react";
import {
  View,
  StyleSheet
} from "react-native";
import MapView, { Marker, Polyline } from "react-native-maps";

const RouteViewScreen = ({ route }) => {

  const { routeData } = route.params;
  const checkpoints = routeData.checkpoints || [];

  if (!checkpoints.length) return null;

  const initialRegion = {
    latitude: checkpoints[0].lat,
    longitude: checkpoints[0].lng,
    latitudeDelta: 0.05,
    longitudeDelta: 0.05
  };

  return (
    <View style={styles.container}>

      <MapView
        style={styles.map}
        initialRegion={initialRegion}
        showsUserLocation={true} // ✅ only display
      >

        {/* 🔵 ROUTE LINE */}
        <Polyline
          coordinates={checkpoints.map(p => ({
            latitude: p.lat,
            longitude: p.lng
          }))}
          strokeWidth={4}
          strokeColor="blue"
        />

        {/* 🔴 CHECKPOINTS */}
        {checkpoints.map((point, index) => (
          <Marker
            key={index}
            coordinate={{
              latitude: point.lat,
              longitude: point.lng
            }}
            title={`Checkpoint ${index + 1}`}
            pinColor={index === 0 ? "green" : "red"}
          />
        ))}

      </MapView>

    </View>
  );
};

export default RouteViewScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1
  },
  map: {
    flex: 1
  }
});