import React, { useState, useEffect, useRef } from "react";
import {
  View, Text, FlatList, TouchableOpacity,
  StyleSheet, ActivityIndicator, PermissionsAndroid
} from "react-native";

import { startTracking, confirmSafe, stopAlarmManually } from "../utils/locationTracker";

const DashboardScreen = ({ route, navigation }) => {

  const { guardId } = route.params;

  const [routes, setRoutes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showSafetyAlert, setShowSafetyAlert] = useState(false);

  const started = useRef(false);

  const requestPermission = async () => {
    const granted = await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION
    );
    return granted === PermissionsAndroid.RESULTS.GRANTED;
  };

  const fetchRoutes = async () => {
  try {
    const res = await fetch(
      `https://patrolsense-backend.onrender.com/api/assignments/${guardId}`
    );

    const data = await res.json();

    console.log("📦 FULL API RESPONSE:", data);

    // 🔥 IMPORTANT FIX
    const routesData = Array.isArray(data) ? data : data.data;

    if (!routesData || routesData.length === 0) {
      console.log("❌ NO ROUTES FOUND");
      setRoutes([]);
      return;
    }

    setRoutes(
      routesData.map((r, i) => ({
        ...r,
        locked: i !== 0
      }))
    );

  } catch (err) {
    console.log("❌ FETCH ERROR:", err);
  } finally {
    setLoading(false);
  }
};

  useEffect(() => {
    fetchRoutes();
  }, []);

  useEffect(() => {

  if (routes.length === 0) {
    console.log("⏳ Waiting for routes...");
    return;
  }

  if (started.current) {
    console.log("⚠️ Already started");
    return;
  }

  const start = async () => {

    console.log("🚀 STARTING TRACKING WITH ROUTES:", routes.length);

    const ok = await requestPermission();

    if (!ok) {
      console.log("❌ Permission denied");
      return;
    }

    startTracking({
      routes,
      guardId,

      onSafetyUI: () => {
        console.log("📢 SAFETY ALERT UI");
        setShowSafetyAlert(true);
      },

      onRouteComplete: (routeId) => {
        console.log("🏁 ROUTE COMPLETED:", routeId);

        setRoutes(prev => {

          const updated = prev.map(r =>
            r._id === routeId
              ? { ...r, status: "completed", locked: true }
              : r
          );

          const index = updated.findIndex(r => r._id === routeId);

          if (index !== -1 && index + 1 < updated.length) {
            updated[index + 1].locked = false;
          }

          return [...updated];
        });
      }
    });

    started.current = true;
  };

  start();

}, [routes]);

  const renderItem = ({ item }) => (
    <View style={styles.card}>

      <Text style={styles.title}>{item.routeName}</Text>

      <Text style={styles.status}>
        {item.status === "completed"
          ? "✅ Completed"
          : item.locked
          ? "🔒 Locked"
          : "🟢 Active"}
      </Text>

      <TouchableOpacity
        disabled={item.locked}
        style={styles.btn}
        onPress={() =>
          navigation.navigate("RouteView", { routeData: item })
        }
      >
        <Text style={styles.btnText}>
          {item.locked ? "Locked" : "View"}
        </Text>
      </TouchableOpacity>

    </View>
  );

  if (loading) {
    return <ActivityIndicator style={{ flex: 1 }} />;
  }

  return (
    <View style={styles.container}>

      <FlatList
        data={routes}
        renderItem={renderItem}
        keyExtractor={(item) => item._id}
      />

      {/* 🚨 SAFETY ALERT UI */}
      {showSafetyAlert && (
        <View style={styles.alert}>

          <Text style={styles.alertText}>
            ⚠️ Are you safe?
          </Text>

          {/* ✅ SAFE BUTTON */}
          <TouchableOpacity
            style={styles.safeBtn}
            onPress={() => {
              setShowSafetyAlert(false);
              confirmSafe();
            }}
          >
            <Text style={styles.btnText}>I AM SAFE</Text>
          </TouchableOpacity>

          {/* 🔕 STOP ALARM BUTTON */}
          <TouchableOpacity
            style={styles.stopBtn}
            onPress={() => {
              stopAlarmManually();
            }}
          >
            <Text style={styles.btnText}>STOP ALARM</Text>
          </TouchableOpacity>

        </View>
      )}

    </View>
  );
};

export default DashboardScreen;

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, backgroundColor: "#0f172a" },

  card: {
    backgroundColor: "#1e293b",
    padding: 15,
    marginBottom: 10,
    borderRadius: 10
  },

  title: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "bold"
  },

  status: {
    color: "#fff",
    marginTop: 5
  },

  btn: {
    marginTop: 10,
    backgroundColor: "green",
    padding: 10,
    borderRadius: 6,
    alignItems: "center"
  },

  btnText: {
    color: "#fff",
    fontWeight: "bold"
  },

  alert: {
    position: "absolute",
    bottom: 30,
    left: 20,
    right: 20,
    backgroundColor: "red",
    padding: 20,
    borderRadius: 12
  },

  alertText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "bold"
  },

  safeBtn: {
    marginTop: 10,
    backgroundColor: "green",
    padding: 12,
    borderRadius: 6,
    alignItems: "center"
  },

  stopBtn: {
    marginTop: 10,
    backgroundColor: "#333",
    padding: 12,
    borderRadius: 6,
    alignItems: "center"
  }
});