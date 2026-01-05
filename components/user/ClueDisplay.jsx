"use client";
import { useEffect, useState } from "react";
import { useQuiz } from "@/context/QuizContext";
import { db } from "@/lib/firebase";
import { ref, onValue } from "firebase/database";
import { Lock, Unlock, Zap, Eye } from "lucide-react";

export default function SecureClueDisplay() {
	const { session, elapsedTime } = useQuiz();
	const [cluesData, setCluesData] = useState([]);
	const [isLoading, setIsLoading] = useState(true);

	// Fetch Clues from Firebase
	useEffect(() => {
		if (session?.gameState !== "ACTIVE" || !session?.currentCaseId) {
			setIsLoading(false);
			return;
		}

		const cluesRef = ref(db, `secureClues/${session.currentCaseId}`);

		const unsubscribe = onValue(cluesRef, (snapshot) => {
			if (snapshot.exists()) {
				const data = snapshot.val();
				// Convert object to array and sort by key (1, 2, 3, 4)
				const sortedClues = Object.entries(data)
					.map(([key, val]) => ({
						id: key,
						...val,
					}))
					.sort((a, b) => Number(a.id) - Number(b.id));

				setCluesData(sortedClues);
			} else {
				setCluesData([]);
			}
			setIsLoading(false);
		});

		return () => unsubscribe();
	}, [session?.gameState, session?.currentCaseId]);

	if (isLoading) {
		return (
			<div className="text-sipcha-500 animate-pulse text-xs text-center py-4">
				Syncing Intelligence Feed...
			</div>
		);
	}

	if (cluesData.length === 0) {
		return (
			<div className="text-sipcha-600 italic text-sm text-center py-4">
				No intelligence data available for this protocol.
			</div>
		);
	}

	return (
		<div className="grid grid-cols-1 gap-6">
			{cluesData.map((clue, index) => {
				// Unlock Logic: Default to every 2 mins (120s) if 'time' is missing
				const unlockTime = clue.time !== undefined ? clue.time : index * 5;
				const isUnlocked = elapsedTime >= unlockTime;
				const timeRemaining = unlockTime - elapsedTime;

				// Image Logic: Fallback to placeholder if undefined
				const imgSrc = clue.image || "/images/placeholder.png";

				return (
					<div
						key={clue.id}
						className={`relative group overflow-hidden rounded-xl transition-all duration-500 border ${
							isUnlocked
								? "bg-sipcha-900/40 border-sipcha-500 shadow-[0_0_20px_rgba(234,179,8,0.1)]"
								: "bg-black/20 border-dashed border-sipcha-800 opacity-60"
						}`}>
						{/* Header Strip */}
						<div
							className={`px-5 py-3 flex justify-between items-center border-b ${
								isUnlocked
									? "bg-sipcha-900/60 border-sipcha-600/50"
									: "bg-transparent border-transparent"
							}`}>
							<div className="flex items-center gap-3">
								<div
									className={`p-1.5 rounded-full ${
										isUnlocked
											? "bg-green-500/20 text-green-400 shadow-[0_0_8px_rgba(74,222,128,0.4)]"
											: "bg-red-900/20 text-red-500"
									}`}>
									{isUnlocked ? <Unlock size={12} /> : <Lock size={12} />}
								</div>
								<h3
									className={`font-black uppercase tracking-widest text-xs ${
										isUnlocked ? "text-gold" : "text-sipcha-600"
									}`}>
									Hint #{index + 1}
								</h3>
							</div>

							{!isUnlocked && timeRemaining > 0 && (
								<div className="flex items-center gap-2 font-mono text-[10px] text-red-400 bg-red-950/30 px-2 py-1 rounded border border-red-900/50">
									<Zap size={10} className="animate-pulse" />
									<span>T-{timeRemaining}s</span>
								</div>
							)}
						</div>

						{/* Content Body */}
						<div className="p-5 relative">
							{isUnlocked ? (
								<div className="w-full">
									{/* Image Display (Always shows placeholder if undefined) */}
									<div className="mb-4 rounded-lg overflow-hidden border border-sipcha-600/30 bg-black/50 relative group/image">
										<img
											src={imgSrc}
											alt={`Hint ${index + 1} Visual`}
											className="w-full h-auto max-h-64 object-cover opacity-90 hover:opacity-100 transition-opacity"
										/>
										<div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover/image:opacity-100 transition-opacity flex items-end justify-center pb-2">
											<span className="text-[10px] text-white uppercase tracking-widest flex items-center gap-1">
												<Eye size={10} /> View Data
											</span>
										</div>
									</div>

									{/* Text Content */}
									<p className="text-sipcha-100 leading-relaxed font-medium text-sm animate-in fade-in slide-in-from-bottom-2 duration-700">
										{clue.content || "No textual data provided."}
									</p>
								</div>
							) : (
								<div className="flex flex-col items-center justify-center w-full text-sipcha-800 gap-3 py-8">
									<div className="w-12 h-1 bg-sipcha-800/50 rounded-full animate-pulse"></div>
									<div className="w-8 h-1 bg-sipcha-800/50 rounded-full animate-pulse delay-75"></div>
									<span className="text-[9px] uppercase tracking-[0.3em] font-black opacity-30 mt-2">
										Encrypted Data
									</span>
								</div>
							)}
						</div>
					</div>
				);
			})}
		</div>
	);
}
