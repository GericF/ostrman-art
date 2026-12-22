import {defineCliConfig} from 'sanity/cli'

export default defineCliConfig({
  api: {
    projectId: process.env.SANITY_STUDIO_PROJECT_ID || 'mzq88be8',
    dataset: process.env.SANITY_STUDIO_DATASET || 'production',
  },
  // Studio će biti na https://ostrman-art.sanity.studio (ako je ime slobodno)
  studioHost: 'ostrman-art',
  deployment: {
    appId: 'byz9d0r80mmmmjiiuam81cua',
    autoUpdates: true,
  },
})
