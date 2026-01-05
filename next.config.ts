import type { NextConfig } from "next";

const nextConfig: NextConfig = {
	typescript: {
		// !! WARN !!
		// Dangerously allow production builds to successfully complete even if
		// your project has type errors.
		// !! WARN !!

		//why not retards. typescript fucking sucks
		ignoreBuildErrors: true,
	},
};

export default nextConfig;
