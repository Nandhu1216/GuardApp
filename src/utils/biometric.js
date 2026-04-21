import ReactNativeBiometrics from "react-native-biometrics";

const rnBiometrics = new ReactNativeBiometrics();

export const verifyFingerprint = async () => {
  try {

    const { available } = await rnBiometrics.isSensorAvailable();

    if (!available) {
      console.log("❌ No biometric available");
      return false;
    }

    const result = await rnBiometrics.simplePrompt({
      promptMessage: "Verify Guard Identity",
    });

    if (result.success) {
      console.log("✅ Fingerprint success");
      return true;
    } else {
      console.log("❌ Fingerprint failed");
      return false;
    }

  } catch (err) {
    console.log("❌ BIOMETRIC ERROR:", err);
    return false;
  }
};