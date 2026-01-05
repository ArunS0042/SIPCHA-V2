import React from "react";
import { PauseOctagon } from "lucide-react";

const PausedScreen = () => (
	<div className="min-h-screen bg-black/90 flex flex-col items-center justify-center p-6 text-center z-50 fixed inset-0 backdrop-blur-sm animate-in fade-in duration-300">
		<div className="p-8 rounded-2xl border-2 border-yellow-500/50 bg-yellow-900/20 shadow-[0_0_50px_rgba(234,179,8,0.2)] flex flex-col items-center max-w-lg w-full">
			<div className="mb-6 p-4 bg-yellow-500/10 rounded-full animate-pulse">
				<PauseOctagon size={64} className="text-yellow-500" />
			</div>

			<h1 className="text-4xl font-black text-white uppercase tracking-widest mb-2">
				Mission Halted
			</h1>

			<div className="h-1 w-24 bg-yellow-500 mx-auto mb-6"></div>

			<p className="text-sipcha-300 text-lg font-mono mb-8">
				Timer has been paused by Mission Control.
				<br />
				Please stand by for resumption.
			</p>

			<div className="flex items-center gap-3 px-6 py-3 bg-black/60 border border-sipcha-700 rounded-lg">
				<span className="relative flex h-3 w-3">
					<span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-yellow-400 opacity-75"></span>
					<span className="relative inline-flex rounded-full h-3 w-3 bg-yellow-500"></span>
				</span>
				<span className="text-xs font-bold text-yellow-500 uppercase tracking-[0.2em]">
					Holding Pattern
				</span>
			</div>
		</div>
	</div>
);

export default PausedScreen;
