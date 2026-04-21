import Geolocation from "react-native-geolocation-service";

let watchId = null;

let routes = [];
let routeIndex = 0;

let checkpoints = [];
let currentIndex = 0;

let startTime = null;
let guardId = null;

let lastHitIndex = -1;

// 🚀 START TRACKING
export const startTracking = (data) => {

  console.log("📤 START TRACKING:", JSON.stringify(data, null, 2));

  if (!data.routes || data.routes.length === 0) {
    console.log("❌ No routes");
    return;
  }

  routes = data.routes;
  routeIndex = data.currentRouteIndex || 0;
  guardId = data.guardId;

  loadRoute(routes[routeIndex]);

  watchId = Geolocation.watchPosition(
    (pos) => {

      const { latitude, longitude, accuracy } = pos.coords;

      console.log("📍 LOCATION:", latitude, longitude);
      console.log("🎯 ACCURACY:", accuracy);

      // ignore bad GPS
      if (accuracy > 50) return;

      const current = { latitude, longitude };

      checkCheckpoint(current);

    },
    (err) => console.log("❌ GPS ERROR:", err),
    {
      enableHighAccuracy: true,
      distanceFilter: 5,
      interval: 3000,
      fastestInterval: 2000
    }
  );
};

// 🛑 STOP
export const stopTracking = () => {
  if (watchId !== null) {
    Geolocation.clearWatch(watchId);
    watchId = null;
  }
};

// 📦 LOAD ROUTE
const loadRoute = (route) => {

  checkpoints = (route.checkpoints || []).filter(
    cp => cp && cp.lat && cp.lng
  );

  currentIndex = 0;
  lastHitIndex = -1;

  startTime = new Date(); // ✅ FIX HERE

  console.log("🛣 Route:", route.routeName);
  console.log("🧪 CHECKPOINTS:", checkpoints);
  console.log("⏱ START TIME:", startTime);
};

// 🎯 CHECKPOINT LOGIC
const checkCheckpoint = (current) => {

  if (!checkpoints.length) return;

  if (currentIndex >= checkpoints.length) {
    console.log("✅ All checkpoints completed");
    return;
  }

  const target = checkpoints[currentIndex];

  if (!target) {
    console.log("❌ Target undefined");
    return;
  }

  console.log("🎯 TARGET:", target);

  const distance = getDistance(
    current.latitude,
    current.longitude,
    target.lat,
    target.lng
  );

  console.log("📏 Distance:", distance);

  // 🔥 radius = 100m
  if (distance < 10 && lastHitIndex !== currentIndex) {

    console.log("✅ CHECKPOINT HIT:", currentIndex);

    lastHitIndex = currentIndex;

    if (currentIndex === 0 && !startTime) {
      startTime = new Date();
    }

    currentIndex++;

    // 🏁 ROUTE COMPLETE
    if (currentIndex >= checkpoints.length) {

      const endTime = new Date();
      const durationInSeconds = Math.floor((endTime - startTime) / 1000);

      const minutes = Math.floor(durationInSeconds / 60);
      const seconds = durationInSeconds % 60;

      const formattedDuration =
       minutes > 0
        ? `${minutes} min ${seconds} sec`
        : `${seconds} sec`;

      console.log("🏁 ROUTE COMPLETED");

      saveReport({
        guardId,
        routeId: routes[routeIndex]._id,
        date: new Date().toISOString().split("T")[0],
        startTime,
        endTime,
        duration: formattedDuration
      });

      routeIndex++;

      if (routeIndex < routes.length) {
        loadRoute(routes[routeIndex]);
      } else {
        stopTracking();
      }
    }
  }
};

// 📡 SAVE REPORT
const saveReport = async (data) => {
  try {

    console.log("📤 Sending Report:", data);

    await fetch(
      "https://patrolsense-backend.onrender.com/api/reports",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data)
      }
    );

    console.log("✅ Report Saved");

  } catch (err) {
    console.log("❌ Report Error:", err);
  }
};

// 📏 DISTANCE
const getDistance = (lat1, lon1, lat2, lon2) => {

  const R = 6371e3;
  const toRad = x => x * Math.PI / 180;

  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) *
    Math.cos(toRad(lat2)) *
    Math.sin(dLon / 2) ** 2;

  return R * (2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
};