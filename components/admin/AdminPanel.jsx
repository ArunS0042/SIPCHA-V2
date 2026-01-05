"use client";
import React, { useState, useEffect } from "react";
// --- ADDED 'History' ICON ---
import { Activity, Trophy, History } from "lucide-react";
import { useQuiz } from "@/context/QuizContext";
import { db } from "@/lib/firebase";
import { ref, onValue } from "firebase/database";

import AdminHeader from "./AdminHeader";
import MissionControl from "./MissionControl";
import GradingFeed from "./GradingFeed";
import StatsCards from "./StatsCards";
// --- ADDED IMPORT ---
import GameHistory from "./GameHistory";

const AdminPanel = () => {
	const { session } = useQuiz();
	const [activeTab, setActiveTab] = useState("control");
	const [submissions, setSubmissions] = useState([]);

	// --- REALTIME SUBMISSION LISTENER ---
	useEffect(() => {
		if (!session.currentCaseId) return;

		const subRef = ref(db, `submissions/${session.currentCaseId}`);
		const unsub = onValue(subRef, (snapshot) => {
			const data = snapshot.val();
			if (data) {
				const subArray = Object.entries(data)
					.map(([id, val]) => ({ id, ...val }))
					.sort((a, b) => {
						// Priority: Ungraded > Recent
						if (a.isGraded === b.isGraded) return b.submittedAt - a.submittedAt;
						return a.isGraded ? 1 : -1;
					});
				setSubmissions(subArray);
			} else {
				setSubmissions([]);
			}
		});
		return () => unsub();
	}, [session.currentCaseId]);

	const pendingCount = submissions.filter((s) => !s.isGraded).length;

	return (
		<div className="min-h-screen text-white font-sans p-6 md:p-12">
			<div className="max-w-7xl mx-auto space-y-8">
				<AdminHeader />

				{/* NAVIGATION */}
				<div className="bg-sipcha-900/60 backdrop-blur-md border border-sipcha-500/30 rounded-xl p-1.5 flex gap-2 shadow-glass sticky top-4 z-50">
					<button
						onClick={() => setActiveTab("control")}
						className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-lg font-bold uppercase tracking-wider transition-all duration-300 ${
							activeTab === "control"
								? "bg-gold text-sipcha-900 shadow-[0_0_20px_rgba(255,215,0,0.3)]"
								: "text-sipcha-400 hover:text-white hover:bg-white/5"
						}`}>
						<Activity size={18} /> Mission Control
					</button>
					<button
						onClick={() => setActiveTab("grading")}
						className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-lg font-bold uppercase tracking-wider transition-all duration-300 ${
							activeTab === "grading"
								? "bg-gold text-sipcha-900 shadow-[0_0_20px_rgba(255,215,0,0.3)]"
								: "text-sipcha-400 hover:text-white hover:bg-white/5"
						}`}>
						<Trophy size={18} /> Grading Feed
						{pendingCount > 0 && (
							<span className="ml-2 bg-red-500 text-white text-[10px] px-2 py-0.5 rounded-full font-black animate-pulse shadow-glow">
								{pendingCount}
							</span>
						)}
					</button>
					{/* --- ADDED HISTORY TAB --- */}
					<button
						onClick={() => setActiveTab("history")}
						className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-lg font-bold uppercase tracking-wider transition-all duration-300 ${
							activeTab === "history"
								? "bg-gold text-sipcha-900 shadow-[0_0_20px_rgba(255,215,0,0.3)]"
								: "text-sipcha-400 hover:text-white hover:bg-white/5"
						}`}>
						<History size={18} /> History
					</button>
				</div>

				{/* CONTENT AREA */}
				<div className="animate-fade-in space-y-6">
					{activeTab === "control" ? (
						<>
							<MissionControl />
							<StatsCards submissions={submissions} />
						</>
					) : activeTab === "grading" ? (
						<GradingFeed
							submissions={submissions}
							currentCaseId={session.currentCaseId}
						/>
					) : (
						<GameHistory />
					)}
				</div>
			</div>
		</div>
	);
};

export default AdminPanel;
