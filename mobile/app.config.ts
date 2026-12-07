// Adds the Firebase config for push (FCM, docs/INTERFACES.md §15) on top of app.json, but only when
// the file is there: google-services.json is gitignored, so a build without it still works, just
// without push. EAS cloud builds get it from the GOOGLE_SERVICES_JSON file secret.
import { existsSync } from 'node:fs'
import type { ConfigContext, ExpoConfig } from 'expo/config'

export default ({ config }: ConfigContext): ExpoConfig => {
  const file = process.env.GOOGLE_SERVICES_JSON ?? './google-services.json'
  return {
    ...(config as ExpoConfig),
    android: { ...config.android, ...(existsSync(file) ? { googleServicesFile: file } : {}) },
  }
}
