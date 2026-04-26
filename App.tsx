import React, { useEffect } from "react";
import { Linking, PermissionsAndroid, Platform } from "react-native";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import PushNotification from "react-native-push-notification";

import LoginScreen from "./src/screens/LoginScreen";
import DashboardScreen from "./src/screens/DashboardScreen";
import RouteViewScreen from "./src/screens/RouteViewScreen";


// 🔔 Notification Configuration
PushNotification.configure({

  onNotification: function(notification){

    console.log("🔔 Notification:", notification);

    const notif = notification as any;

    const mapLink =
      notif.userInfo?.mapLink ||
      notif.data?.mapLink;

    if(mapLink){
      Linking.openURL(mapLink);
    }

  },

  popInitialNotification:true,
  requestPermissions:true

});


// 🔔 Notification Channel
PushNotification.createChannel(
{
  channelId:"danger-alert",
  channelName:"Danger Alerts",
  importance:4,
  vibrate:true
},
(created)=>
 console.log("Channel created:",created)
);



const Stack = createNativeStackNavigator();

const App = () => {

  useEffect(()=>{

    // ✅ Android 13+ notification permission
    const askPermission = async()=>{

      if(
        Platform.OS==="android" &&
        Platform.Version >=33
      ){

        await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS
        );

      }

    };

    askPermission();

  },[]);



  return (
    <NavigationContainer>

      <Stack.Navigator>

        <Stack.Screen
          name="Login"
          component={LoginScreen}
          options={{ headerShown:false }}
        />

        <Stack.Screen
          name="Dashboard"
          component={DashboardScreen}
        />

        <Stack.Screen
          name="RouteView"
          component={RouteViewScreen}
        />

      </Stack.Navigator>

    </NavigationContainer>
  );

};

export default App;