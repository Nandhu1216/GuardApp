import React, { useState } from "react";
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, Alert, ActivityIndicator
} from "react-native";
import messaging from "@react-native-firebase/messaging";
import { decode as atob } from "base-64";
import { jwtDecode } from "jwt-decode";

if (!global.atob) {
  global.atob = atob;
}

const LoginScreen = ({ navigation }) => {

  const [employeeId, setEmployeeId] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  // 🔥 SAFE TOKEN FUNCTION
  const getDeviceToken = async () => {
  try {
    // 🔥 REQUIRED (THIS WAS MISSING)
    await messaging().registerDeviceForRemoteMessages();

    await messaging().requestPermission();

    const token = await messaging().getToken();

    console.log("🔥 DEVICE TOKEN:", token);

    return token;

  } catch (err) {
    console.log("TOKEN ERROR:", err);
    return null;
  }
};

  const handleLogin = async () => {

    if (!employeeId || !password) {
      Alert.alert("Error", "Enter all fields");
      return;
    }

    try {
      setLoading(true);
      console.log("STEP 1: Start login");

      const res = await fetch(
        "https://patrolsense-backend.onrender.com/api/auth/login",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ employeeId, password })
        }
      );

      console.log("STEP 2: Got response");

      const text = await res.text();
      const data = text ? JSON.parse(text) : {};

      console.log("STEP 3: Parsed data", data);

      if (res.ok) {

        // ✅ SAFE TOKEN CHECK
        if (!data.token) {
          console.log("❌ TOKEN MISSING:", data);
          Alert.alert("Error", "Login failed (no token)");
          return;
        }

        const decoded = jwtDecode(data.token);
        const guardId = decoded.id;

        // 🔥 NON-BLOCKING TOKEN SAVE
        getDeviceToken().then((deviceToken) => {
          if (deviceToken) {
            fetch("https://patrolsense-backend.onrender.com/api/users/save-token", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                guardId,
                deviceToken
              })
            });
          }
        });

        console.log("STEP 4: Navigating");

        Alert.alert("Success", "Login Successful");

        navigation.replace("Dashboard", {
          guardId,
          token: data.token
        });

      } else {
        Alert.alert("Login Failed", data.message || "Invalid credentials");
      }

    } catch (err) {
      console.log("LOGIN ERROR:", err);
      Alert.alert("Error", "Server not reachable");
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>

      <Text style={styles.title}>Guard Login</Text>

      <TextInput
        placeholder="Employee ID"
        placeholderTextColor="#888"
        style={styles.input}
        value={employeeId}
        onChangeText={setEmployeeId}
      />

      <TextInput
        placeholder="Password"
        placeholderTextColor="#888"
        secureTextEntry
        style={styles.input}
        value={password}
        onChangeText={setPassword}
      />

      <TouchableOpacity style={styles.button} onPress={handleLogin}>
        {loading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.buttonText}>Login</Text>
        )}
      </TouchableOpacity>

    </View>
  );
};

export default LoginScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    padding: 20,
    backgroundColor: "#fff"
  },
  title: {
    fontSize: 28,
    fontWeight: "bold",
    marginBottom: 30,
    textAlign: "center",
    color: "#000"
  },
  input: {
    borderWidth: 1,
    marginBottom: 15,
    padding: 12,
    borderRadius: 10,
    borderColor: "#ccc",
    color: "#000"
  },
  button: {
    backgroundColor: "#000",
    padding: 15,
    borderRadius: 10,
    alignItems: "center"
  },
  buttonText: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 16
  }
});