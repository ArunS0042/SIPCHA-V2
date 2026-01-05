/** @type {import('tailwindcss').Config} */
module.exports = {
	content: [
		"./pages/**/*.{js,ts,jsx,tsx,mdx}",
		"./components/**/*.{js,ts,jsx,tsx,mdx}",
		"./app/**/*.{js,ts,jsx,tsx,mdx}",
	],
	theme: {
		extend: {
			colors: {
				// 1. Move GOLD here so "text-gold" works
				gold: "#FFD700",

				// 2. Keep SIPCHA colors (removed nested gold)
				sipcha: {
					900: "#2A1B18",
					800: "#3E2723",
					700: "#5D4037",
					500: "#8D6E63",
					400: "#A1887F",
					300: "#D7CCC8",
					100: "#EFEBE9",
				},
			},
			backgroundImage: {
				"bronze-gradient":
					"linear-gradient(135deg, #2A1B18 0%, #4E342E 50%, #2A1B18 100%)",
				"metallic-sheen": "linear-gradient(45deg, #8D6E63, #A1887F, #8D6E63)",
				// This makes "bg-gold-shine" work
				"gold-shine":
					"linear-gradient(to right, #bf953f, #fcf6ba, #b38728, #fbf5b7, #aa771c)",
			},
			boxShadow: {
				glow: "0 0 15px rgba(161, 136, 127, 0.3)",
				glass: "0 8px 32px 0 rgba(0, 0, 0, 0.37)",
			},
			fontFamily: {
				sans: ["var(--font-inter)", "sans-serif"],
				display: ["var(--font-montserrat)", "sans-serif"],
			},
		},
	},
	plugins: [],
};
