import React from "react";
import { Radio } from "lucide-react";

const WaitingScreen = ({ teamName }) => (
	<div className="min-h-screen bg-bronze-gradient flex flex-col items-center justify-center p-6 text-center relative overflow-hidden">
		<div className="max-w-md w-full bg-sipcha-900/50 backdrop-blur-xl border border-sipcha-500/30 p-10 rounded-2xl shadow-2xl relative z-10 animate-fade-in-up">
			<div className="flex justify-center mb-8">
				<div className="w-20 h-20 bg-black/40 rounded-full flex items-center justify-center border border-sipcha-600 shadow-[0_0_30px_rgba(234,179,8,0.1)]">
					<Radio size={32} className="text-sipcha-300 animate-pulse" />
				</div>
			</div>

			<h1 className="text-4xl font-black text-white uppercase tracking-wider mb-2">
				Stand By
			</h1>
			<div className="h-1 w-20 bg-gold mx-auto mb-6"></div>

			<p className="text-sipcha-200 text-lg mb-8 leading-relaxed">
				Welcome, <span className="text-gold font-bold">{teamName}</span>.<br />
				Mission Control has not yet initiated the protocol.
			</p>

			<div className="bg-black/40 border border-sipcha-800 rounded-lg p-4 flex items-center justify-center gap-3">
				<span className="relative flex h-3 w-3">
					<span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-yellow-400 opacity-75"></span>
					<span className="relative inline-flex rounded-full h-3 w-3 bg-yellow-500"></span>
				</span>
				<span className="text-xs font-mono text-sipcha-400 uppercase tracking-widest">
					Awaiting Signal...
				</span>
			</div>
		</div>
	</div>
);

export default WaitingScreen;
