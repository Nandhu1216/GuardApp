import Geolocation from "react-native-geolocation-service";
import { playAlarm, stopAlarm } from "./alarm";
import { verifyFingerprint } from "./biometric";
import { showDangerNotification } from "./notification";
let watchId = null;

let routes = [];
let routeIndex = 0;

let checkpoints = [];
let currentIndex = 0;

let startTime = null;
let guardId = null;

let lastHitIndex = -1;

// 📍 LOCATION
let lastLocation = null;
let lastMovementLocation = null;

// ⏱ SAFETY
let lastUpdateTime = Date.now();
let waitingForResponse = false;
let alertSent = false;

// 🚨 GPS
let gpsAlertSent = false;
let gpsFailCount = 0;

// 🔐 BIOMETRIC
let verifying = false;

// CALLBACKS
let onSafetyUI = null;
let onRouteComplete = null;

// 🚀 START TRACKING
export const startTracking = (data) => {

  if (watchId) {
    console.log("⚠️ Already started");
    return;
  }

  console.log("🚀 START TRACKING");

  routes = data.routes;
  routeIndex = data.currentRouteIndex || 0;
  guardId = data.guardId;

  onSafetyUI = data.onSafetyUI;
  onRouteComplete = data.onRouteComplete;

  if (!routes || routes.length === 0) {
    console.log("❌ No routes");
    return;
  }

  loadRoute(routes[routeIndex]);

  // 📡 LIVE TRACKING
  watchId = Geolocation.watchPosition(
    (pos) => {

      const { latitude, longitude, accuracy } = pos.coords;

      const current = { latitude, longitude };
      lastLocation = current;

      console.log("📍 LOCATION:", latitude, longitude);
      console.log("🎯 Accuracy:", accuracy);

      // ⚠️ LOW ACCURACY
      if (accuracy > 50) {
        lastUpdateTime = Date.now();
        return;
      }

      // ✅ MOVEMENT CHECK
      if (!lastMovementLocation) {
        lastMovementLocation = current;
      } else {

        const moveDist = getDistance(
          lastMovementLocation.latitude,
          lastMovementLocation.longitude,
          current.latitude,
          current.longitude
        );

        console.log("📏 Distance:", moveDist);

        if (moveDist > 30 && accuracy < 30) {

          console.log("✅ REAL MOVEMENT");

          lastMovementLocation = current;
          lastUpdateTime = Date.now();

          waitingForResponse = false;
          alertSent = false;
        }
      }

      checkCheckpoint(current);

    },
    (err) => {
      console.log("❌ WATCH ERROR:", err);
    },
    {
      enableHighAccuracy: true,
      distanceFilter: 5,
      interval: 3000,
      fastestInterval: 2000
    }
  );

  // 🚨 GPS OFF CHECK
  setInterval(() => {

    Geolocation.getCurrentPosition(
      () => {
        console.log("✅ GPS OK");
        gpsFailCount = 0;
        gpsAlertSent = false;
      },
      (error) => {

        if (error.code === 2 || error.code === 3) return;

        if (error.code === 1) {

          gpsFailCount++;

          if (gpsFailCount >= 2 && !gpsAlertSent) {

            console.log("🚨 GPS OFF");

            gpsAlertSent = true;

            playAlarm();
            triggerAlert("GPS turned OFF");
          }
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0
      }
    );

  }, 10000);

  // ⏱ IDLE CHECK
  setInterval(() => {

    if (verifying) {
      console.log("⏸ Skipping idle (biometric)");
      return;
    }

    const diff = (Date.now() - lastUpdateTime) / 1000;

    console.log("⏱ Idle:", diff);

    if (diff > 60 && !waitingForResponse && !alertSent) {

      console.log("⚠️ NO MOVEMENT");

      waitingForResponse = true;

      if (onSafetyUI) onSafetyUI();

      setTimeout(() => {
        if (waitingForResponse) {

          console.log("🚨 NO RESPONSE");

          playAlarm();
          triggerAlert("No movement for 1 minute");

          alertSent = true;
        }
      }, 30000);
    }

  }, 5000);
};

// ✅ SAFE BUTTON
export const confirmSafe = () => {
  console.log("✅ USER SAFE");

  waitingForResponse = false;
  alertSent = false;
  lastUpdateTime = Date.now();

  stopAlarm();
};

// 🔕 STOP ALARM
export const stopAlarmManually = () => {
  stopAlarm();
};

// 📦 LOAD ROUTE
const loadRoute = (route) => {
  checkpoints = (route.checkpoints || []).filter(cp => cp?.lat && cp?.lng);
  currentIndex = 0;
  lastHitIndex = -1;
  startTime = null;

  console.log("🛣 ROUTE:", route.routeName);
};

// 🎯 CHECKPOINT + FINGERPRINT
const checkCheckpoint = (current) => {

  if (!checkpoints.length) return;

  const target = checkpoints[currentIndex];

  const dist = getDistance(
    current.latitude,
    current.longitude,
    target.lat,
    target.lng
  );

  console.log("📏 DIST:", dist);

  if (dist < 100 && lastHitIndex !== currentIndex && !verifying) {

    console.log("🛑 CHECKPOINT HIT → VERIFY");

    verifying = true;
    waitingForResponse = true;

    verifyFingerprint().then((success) => {

      verifying = false;
      waitingForResponse = false;

      if (!success) {

        console.log("❌ FINGERPRINT FAILED");

        playAlarm();
        triggerAlert("Unauthorized checkpoint access");

        return;
      }

      console.log("✅ FINGERPRINT SUCCESS");

      lastHitIndex = currentIndex;

      if (currentIndex === 0 && !startTime) {
        startTime = new Date();
      }

      currentIndex++;

      if (currentIndex >= checkpoints.length) {

        const completed = routes[routeIndex];

        console.log("🏁 ROUTE COMPLETED");

        const endTime = new Date();
        const duration = Math.floor((endTime - startTime) / 1000);

        saveReport({
          guardId,
          routeId: completed._id,
          date: new Date().toISOString().split("T")[0],
          startTime,
          endTime,
          duration
        });

        if (onRouteComplete) {
          onRouteComplete(completed._id);
        }

        routeIndex++;

        if (routeIndex < routes.length) {
          loadRoute(routes[routeIndex]);
        } else {
          stopTracking();
        }
      }

    });

    // ⏱ timeout
    setTimeout(() => {
      if (verifying) {
        verifying = false;

        playAlarm();
        triggerAlert("Fingerprint not verified");
      }
    }, 20000);
  }
};

// 🚨 ALERT
const triggerAlert = async (message) => {

  let mapLink = "Location unavailable";

  if (lastLocation) {
    mapLink =
      `https://www.google.com/maps/search/?api=1&query=${lastLocation.latitude},${lastLocation.longitude}`;
  }

  console.log("🚨 ALERT:", message);
  console.log("📍", mapLink);

  // 🔔 SHOW LOCK SCREEN NOTIFICATION
  showDangerNotification(mapLink);

  try {

    await fetch(
      "https://patrolsense-backend.onrender.com/api/alerts",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          guardId,
          message,
          mapLink
        })
      }
    );

    console.log("✅ ALERT SENT");

  } catch (err) {
    console.log("❌ ALERT ERROR:", err);
  }

};

// 📡 REPORT
const saveReport = async (data) => {
  try {
    console.log("📤 REPORT:", data);

    await fetch("https://patrolsense-backend.onrender.com/api/reports", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data)
    });

    console.log("✅ REPORT SAVED");

  } catch (err) {
    console.log("❌ REPORT ERROR:", err);
  }
};

// 🛑 STOP
export const stopTracking = () => {
  if (watchId) {
    Geolocation.clearWatch(watchId);
    watchId = null;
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