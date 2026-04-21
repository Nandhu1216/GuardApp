import React from "react";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";

import LoginScreen from "./src/screens/LoginScreen";
import DashboardScreen from "./src/screens/DashboardScreen"; // ✅ ADD THIS
import RouteViewScreen from "./src/screens/RouteViewScreen";


const Stack = createNativeStackNavigator();

const App = () => {
  return (
    <NavigationContainer>
      <Stack.Navigator>

        <Stack.Screen
          name="Login"
          component={LoginScreen}
          options={{ headerShown: false }}
        />

        <Stack.Screen
          name="Dashboard"   // ✅ MUST MATCH THIS NAME
          component={DashboardScreen}
        />
        <Stack.Screen 
          name="RouteView" component={RouteViewScreen} 
        />

      </Stack.Navigator>
    </NavigationContainer>
  );
};

export default App;