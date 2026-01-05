"use client";
import { useEffect, useState } from "react";
import { useQuiz } from "@/context/QuizContext";
import { db } from "@/lib/firebase";
import { ref, onValue } from "firebase/database";

export default function BigScreenDisplay() {
	const { session, elapsedTime } = useQuiz();
	const [teams, setTeams] = useState([]);

	// Calculate progress percentage for the bar (Max time 480s / 8 mins)
	const progressPercent = Math.min(100, (elapsedTime / 480) * 100);

	// Helper: Format Time MM:SS
	const formatTime = (sec) => {
		const m = Math.floor(sec / 60)
			.toString()
			.padStart(2, "0");
		const s = (sec % 60).toString().padStart(2, "0");
		return `${m}:${s}`;
	};

	// Helper: Format Finish Time relative to start
	const calculateFinishTime = (submittedAt) => {
		if (!session.startTime) return "--:--";
		const duration = Math.floor((submittedAt - session.startTime) / 1000);
		return formatTime(duration);
	};

	// Listen to submissions to track "Finishers"
	useEffect(() => {
		if (!session.currentCaseId) return;

		const subRef = ref(db, `submissions/${session.currentCaseId}`);
		const unsub = onValue(subRef, (snapshot) => {
			const data = snapshot.val();
			if (data) {
				// Sort by submittedAt to show who finished 1st, 2nd, 3rd...
				const finishedTeams = Object.values(data).sort(
					(a, b) => a.submittedAt - b.submittedAt
				);
				setTeams(finishedTeams);
			} else {
				setTeams([]);
			}
		});

		return () => unsub();
	}, [session.currentCaseId, session.startTime]);

	return (
		<div className="min-h-screen bg-slate-900 text-white flex flex-col items-center justify-start p-8 relative overflow-hidden font-sans">
			{/* Background Pulse Effect */}
			<div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-blue-600 via-purple-600 to-blue-600 animate-pulse"></div>

			{/* --- HEADER & TIMER --- */}
			<div className="z-10 text-center mb-12 mt-8 w-full">
				<h1 className="text-3xl md:text-5xl font-black tracking-tight mb-2 text-slate-400 uppercase">
					Live Competition Status
				</h1>

				{/* Massive Timer Display */}
				<div className="flex justify-center items-center gap-8">
					<div
						className={`text-[120px] md:text-[200px] leading-none font-mono font-bold tabular-nums tracking-tighter ${
							elapsedTime > 420 ? "text-red-500 animate-pulse" : "text-white"
						}`}>
						{session.gameState === "ACTIVE" || session.gameState === "FINISHED"
							? formatTime(elapsedTime)
							: "00:00"}
					</div>
				</div>

				{/* Game State Badge */}
				<div className="mt-4">
					<span
						className={`px-8 py-2 rounded-full text-2xl font-bold uppercase tracking-widest shadow-lg ${
							session.gameState === "ACTIVE"
								? "bg-green-600 text-white"
								: session.gameState === "FINISHED"
								? "bg-red-600 text-white"
								: "bg-slate-700 text-slate-400"
						}`}>
						{session.gameState}
					</span>
				</div>
			</div>

			{/* --- PROGRESS BAR --- */}
			<div className="w-full max-w-6xl h-8 bg-slate-800 rounded-full mb-16 overflow-hidden border border-slate-700 shadow-inner relative">
				<div
					className="h-full bg-gradient-to-r from-blue-500 via-indigo-500 to-purple-500 transition-all duration-1000 ease-linear"
					style={{ width: `${progressPercent}%` }}>
					{/* Shimmer effect inside bar */}
					<div className="w-full h-full bg-white opacity-20 animate-pulse"></div>
				</div>
			</div>

			{/* --- FINISHERS GRID --- */}
			<div className="w-full max-w-7xl">
				<div className="flex items-end justify-between border-b border-slate-700 pb-4 mb-6">
					<h2 className="text-4xl font-bold text-white">
						Completed Teams{" "}
						<span className="text-green-500 text-2xl align-top ml-2">
							{teams.length}
						</span>
					</h2>
					<div className="text-slate-500 font-mono text-lg">Real-time Feed</div>
				</div>

				{teams.length === 0 ? (
					<div className="flex flex-col items-center justify-center py-20 border-4 border-dashed border-slate-800 rounded-3xl bg-slate-800/30">
						<span className="text-6xl mb-4 opacity-50">⏱️</span>
						<p className="text-3xl text-slate-500 font-light">
							Race in progress...
						</p>
					</div>
				) : (
					<div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
						{teams.map((team, index) => (
							<div
								key={index}
								className="bg-slate-800 border-l-8 border-green-500 p-6 rounded-lg shadow-2xl transform transition-all duration-500 hover:scale-105 animate-fade-in">
								<div className="flex justify-between items-start mb-3">
									<div className="text-4xl">🏁</div>
									<div className="text-right">
										<span className="block text-xs text-slate-400 uppercase font-bold">
											Finish Time
										</span>
										<span className="font-mono text-green-400 font-bold text-2xl">
											{calculateFinishTime(team.submittedAt)}
										</span>
									</div>
								</div>
								<h3
									className="font-bold text-white text-2xl truncate mb-1"
									title={team.teamName}>
									{team.teamName}
								</h3>
								<p className="text-slate-400 text-sm truncate">
									{team.memberName}
								</p>

								{/* Rank Badge */}
								<div className="absolute -top-3 -right-3 bg-white text-slate-900 font-black w-10 h-10 flex items-center justify-center rounded-full shadow-lg border-4 border-slate-900 z-10">
									{index + 1}
								</div>
							</div>
						))}
					</div>
				)}
			</div>
		</div>
	);
}
