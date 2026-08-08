/** @type {import('next').NextConfig} */
const nextConfig = {
  reactCompiler: true,
  // Mongoose relies on dynamic requires and must not be bundled by Turbopack.
  serverExternalPackages: ["mongoose"],
};

export default nextConfig;
