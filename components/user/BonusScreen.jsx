"use client";

import { Zap, ShieldAlert, ArrowRight, XCircle } from "lucide-react";

const BonusScreen = ({ onActivate, onSkip, isProcessing }) => {
	return (
		<div className="min-h-screen bg-black/95 flex flex-col items-center justify-center p-6 relative overflow-hidden z-50">
			{/* Background Effects */}
			<div className="absolute inset-0 bg-[url('/grid-pattern.png')] opacity-20"></div>
			<div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-purple-600/20 rounded-full blur-[100px] animate-pulse"></div>

			<div className="relative z-10 max-w-2xl w-full text-center space-y-8 animate-in fade-in zoom-in duration-500">
				{/* Header Icon */}
				<div className="mx-auto w-24 h-24 bg-purple-900/30 rounded-full flex items-center justify-center border-2 border-purple-500 shadow-[0_0_40px_rgba(168,85,247,0.4)]">
					<Zap
						size={48}
						className="text-purple-400 fill-purple-400 animate-pulse"
					/>
				</div>

				{/* Text Content */}
				<div className="space-y-4">
					<h1 className="text-5xl font-black text-transparent bg-clip-text bg-gradient-to-r from-purple-400 via-white to-purple-400 uppercase tracking-widest leading-tight drop-shadow-sm">
						Tactical Advantage
						<br />
						Available
					</h1>
					<p className="text-sipcha-300 text-lg max-w-lg mx-auto leading-relaxed border-l-2 border-purple-500 pl-4 text-left bg-purple-900/10 p-4 rounded-r-lg">
						Your team has a <strong>Bonus Card</strong> active.
						<br />
						You can activate it now to enable a{" "}
						<strong>Score Multiplier</strong> for this mission.
						<br />
						<br />
						<span className="text-purple-300 font-bold italic">
							WARNING: You must decide BEFORE viewing the clinical data.
						</span>
					</p>
				</div>

				{/* Action Buttons */}
				<div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-12">
					{/* ACTIVATE BUTTON */}
					<button
						onClick={onActivate}
						disabled={isProcessing}
						className="group relative overflow-hidden bg-purple-600 hover:bg-purple-500 text-white p-1 rounded-xl transition-all hover:scale-[1.02] shadow-[0_0_30px_rgba(147,51,234,0.3)]">
						<div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1000"></div>
						<div className="bg-black/20 h-full rounded-lg px-8 py-6 flex flex-col items-center justify-center gap-2 backdrop-blur-sm border border-white/10">
							<span className="text-2xl font-black uppercase tracking-widest flex items-center gap-2">
								<Zap size={24} fill="currentColor" /> Activate
							</span>
							<span className="text-[10px] font-mono opacity-80 uppercase tracking-wider">
								Apply Multiplier to Score
							</span>
						</div>
					</button>

					{/* SKIP BUTTON */}
					<button
						onClick={onSkip}
						disabled={isProcessing}
						className="group bg-transparent border border-sipcha-700 hover:border-sipcha-500 text-sipcha-400 hover:text-white p-1 rounded-xl transition-all">
						<div className="h-full rounded-lg px-8 py-6 flex flex-col items-center justify-center gap-2">
							<span className="text-xl font-bold uppercase tracking-widest flex items-center gap-2 group-hover:text-red-400 transition-colors">
								<XCircle size={24} /> Decline
							</span>
							<span className="text-[10px] font-mono opacity-60 uppercase tracking-wider">
								Save for next mission
							</span>
						</div>
					</button>
				</div>
			</div>
		</div>
	);
};

export default BonusScreen;
