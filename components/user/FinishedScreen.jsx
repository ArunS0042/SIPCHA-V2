// @/components/user/FinishedScreen.jsx
"use client";

import React from "react";
import { Award, CheckCircle } from "lucide-react";
import StealPrivilegePanel from "@/components/user/StealPrivilegePanel";
import ChallengeButton from "@/components/user/ChallengeButton";

const FinishedScreen = ({ score, canStealSpecialPrivilege }) => (
	<div className="min-h-screen bg-bronze-gradient flex flex-col items-center justify-center p-6 text-center animate-in fade-in zoom-in duration-500">
		<div className="p-6 bg-green-500/20 rounded-full mb-6 border border-green-500 shadow-[0_0_40px_rgba(34,197,94,0.4)]">
			<Award size={80} className="text-green-400" />
		</div>

		<h1 className="text-5xl font-black text-white uppercase tracking-widest mb-2">
			Mission Completed
		</h1>
		<p className="text-sipcha-300 text-xl mb-10 font-mono">
			Diagnostic protocol terminated.
		</p>

		<div className="bg-black/40 border border-sipcha-700 p-8 rounded-xl w-full max-w-md backdrop-blur-md">
			<div className="text-xs text-sipcha-500 uppercase font-bold tracking-[0.2em] mb-4">
				Final Evaluation
			</div>

			<div className="flex flex-col items-center gap-2">
				<span className="text-6xl font-black text-white drop-shadow-lg">
					{score || 0}
				</span>
				<span className="text-green-400 font-bold uppercase tracking-widest text-sm">
					Total Points Awarded
				</span>
			</div>

			<div className="mt-8 pt-6 border-t border-sipcha-800 flex items-center justify-center gap-2 text-sipcha-400 text-sm">
				<CheckCircle size={16} /> Data transmitted &amp; verified.
			</div>
		</div>

		<StealPrivilegePanel canSteal={canStealSpecialPrivilege} />

		<ChallengeButton />
	</div>
);

export default FinishedScreen;
