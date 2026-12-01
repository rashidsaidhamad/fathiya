import type { NextConfig } from "next";
import { networkInterfaces } from "node:os";

// In development, let phones and tablets on the same Wi-Fi load the dev server
// through this computer's network address (it changes between networks, so detect it).
const localNetworkAddresses = Object.values(networkInterfaces())
  .flat()
  .filter((net) => net && net.family === "IPv4" && !net.internal)
  .map((net) => net!.address);

const nextConfig: NextConfig = {
  allowedDevOrigins: localNetworkAddresses,
};

export default nextConfig;
