import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Teams loads tabs in an iframe from an https:// origin. For local dev, run
// `npm run dev` and tunnel port 53000 with ngrok or a VS Code dev tunnel,
// then put the tunnel URL in appPackage/manifest.json.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 53000,
    // Allow the app to be reached through tunnel hostnames (ngrok, devtunnels).
    allowedHosts: true,
  },
});
