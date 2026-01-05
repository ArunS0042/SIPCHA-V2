import React from "react";

const AdminHeader = () => {
	return (
		<header className="flex flex-col md:flex-row justify-between items-end border-b border-sipcha-500/50 pb-6 relative overflow-visible">
			{/* Ambient Background Glow */}
			<div className="absolute top-[-50px] left-[-50px] w-64 h-64 bg-gold/10 rounded-full blur-[100px] pointer-events-none"></div>

			<div className="relative z-10">
				<h1 className="text-5xl font-black text-transparent bg-clip-text bg-gradient-to-r from-gold via-white to-gold tracking-tighter italic uppercase drop-shadow-sm">
					Sipcha<span className="text-white">Admin</span>
				</h1>
				<p className="text-sipcha-300 tracking-[0.3em] uppercase text-xs mt-2 font-bold pl-1">
					Secure Command Interface
				</p>
			</div>

			<div className="text-right mt-4 md:mt-0 flex items-center gap-3 bg-black/30 px-4 py-2 rounded-full border border-white/10">
				<div className="relative flex h-3 w-3">
					<span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
					<span className="relative inline-flex rounded-full h-3 w-3 bg-green-500"></span>
				</div>
				<span className="text-xs text-sipcha-200 uppercase font-bold tracking-widest">
					Network Secure
				</span>
			</div>
		</header>
	);
};

export default AdminHeader;
