import React from "react";
import { Loader2 } from "lucide-react";

const LoadingScreen = () => (
	<div className="min-h-screen bg-bronze-gradient flex flex-col items-center justify-center relative overflow-hidden">
		<div className="absolute inset-0 bg-[url('/grid-pattern.png')] opacity-10"></div>
		<div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-gold/10 rounded-full blur-3xl animate-pulse"></div>

		<div className="relative z-10 flex flex-col items-center gap-6">
			<div className="relative">
				<div className="absolute inset-0 bg-gold blur-lg opacity-20 animate-pulse"></div>
				<Loader2 size={64} className="text-gold animate-spin relative z-10" />
			</div>
			<div className="text-center space-y-2">
				<h2 className="text-2xl font-black text-transparent bg-clip-text bg-gold-shine uppercase tracking-widest">
					System Initializing
				</h2>
				<p className="text-sipcha-400 font-mono text-xs uppercase tracking-[0.3em] animate-pulse">
					Establishing Secure Uplink...
				</p>
			</div>
		</div>
	</div>
);

export default LoadingScreen;
