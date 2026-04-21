import SoundPlayer from "react-native-sound-player";

export const playAlarm = () => {
  try {
    SoundPlayer.playSoundFile("alarm", "mp3"); // alarm.mp3
  } catch (e) {
    console.log("Sound error:", e);
  }
};

export const stopAlarm = () => {
  try {
    SoundPlayer.stop();
  } catch (e) {
    console.log("Stop error:", e);
  }
};