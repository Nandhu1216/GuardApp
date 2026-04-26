import PushNotification from "react-native-push-notification";

PushNotification.createChannel(
{
 channelId:"danger-alert",
 channelName:"Danger Alerts",
 importance:4,
 vibrate:true
},
(created)=>{
 console.log("Channel created:",created);
}
);

export const showDangerNotification=(mapLink)=>{

 PushNotification.localNotification({

   channelId:"danger-alert",

   title:"🚨 PATROL EMERGENCY",

   message:"Guard may be in danger. Tap for location",

   bigText:
`Emergency detected

Location:
${mapLink}`,

   priority:"high",
   importance:"high",

   visibility:"public",

   playSound:true,
   soundName:"default",

   vibrate:true,

   ongoing:true,

   userInfo:{
     mapLink
   }

 });

};