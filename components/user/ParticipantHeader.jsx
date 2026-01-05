import React from "react";
import { LogOut } from "lucide-react";

const ParticipantHeader = ({ user, elapsedTime, logoutUser }) => {
	const displayName = user?.teamName || user?.real_name || "Unknown Team";

	const formatTime = (sec) => {
		const m = Math.floor(sec / 60)
			.toString()
			.padStart(2, "0");
		const s = (sec % 60).toString().padStart(2, "0");
		return `${m}:${s}`;
	};

	return (
		<header className="bg-sipcha-900/90 backdrop-blur border-b border-sipcha-500/30 sticky top-0 z-50 transition-all duration-300">
			<div className="max-w-7xl mx-auto px-4 py-4 flex flex-col md:flex-row justify-between items-center gap-4">
				{/* Logo & Team */}
				<div className="flex items-center gap-4">
					<div className="w-12 h-12 bg-gold-shine rounded flex items-center justify-center text-sipcha-900 font-black text-xl italic shadow-glow">
						S2
					</div>
					<div>
						<h1 className="text-xl font-bold tracking-tight text-white uppercase italic">
							The Sipcha 2
						</h1>
						<div className="flex items-center gap-2 text-xs text-sipcha-300 font-mono uppercase">
							<span className="w-2 h-2 rounded-full bg-green-500 animate-pulse shadow-[0_0_8px_#22c55e]"></span>
							Team: {/* UPDATED DISPLAY LOGIC */}
							<span className="text-white font-bold">{displayName}</span>
							<button
								onClick={logoutUser}
								className="ml-2 text-[10px] text-red-400 border border-red-900 bg-red-900/10 px-2 py-0.5 rounded hover:bg-red-900 hover:text-white transition-colors uppercase">
								<LogOut size={12} className="inline-block mb-0.5" /> Logout
							</button>
						</div>
					</div>
				</div>

				{/* Timer */}
				<div className="flex items-center gap-4 bg-black/40 px-6 py-2 rounded-full border border-sipcha-700 shadow-inner">
					<span className="text-xs font-bold text-sipcha-400 uppercase tracking-widest flex items-center gap-2">
						Timer
					</span>
					<span
						className={`text-3xl font-mono font-bold tabular-nums ${
							elapsedTime > 420
								? "text-red-500 animate-pulse drop-shadow-[0_0_8px_rgba(239,68,68,0.5)]"
								: "text-white"
						}`}>
						{formatTime(elapsedTime)}
					</span>
				</div>
			</div>
		</header>
	);
};

export default ParticipantHeader;
