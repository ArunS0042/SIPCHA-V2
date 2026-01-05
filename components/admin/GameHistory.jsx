"use client";
import React, { useState, useEffect } from "react";
import { History, ChevronDown, Trophy, Calendar } from "lucide-react";
import { db } from "@/lib/firebase";
import { ref, onValue } from "firebase/database";

const GameHistory = () => {
	const [history, setHistory] = useState([]);
	const [expandedId, setExpandedId] = useState(null);

	useEffect(() => {
		const historyRef = ref(db, "history");
		const unsub = onValue(historyRef, (snapshot) => {
			if (snapshot.exists()) {
				const data = snapshot.val();
				const list = Object.entries(data)
					.map(([key, val]) => ({
						id: key,
						...val,
					}))
					.sort((a, b) => b.timestamp - a.timestamp); // Newest first
				setHistory(list);
			} else {
				setHistory([]);
			}
		});
		return () => unsub();
	}, []);

	const formatDate = (ts) => {
		return new Date(ts).toLocaleString("en-US", {
			month: "short",
			day: "numeric",
			hour: "2-digit",
			minute: "2-digit",
		});
	};

	const toggleExpand = (id) => {
		setExpandedId(expandedId === id ? null : id);
	};

	return (
		<div className="space-y-4">
			<h2 className="text-xl font-bold text-white flex items-center gap-2 mb-6 uppercase tracking-wider">
				<History className="text-gold" /> Mission Archives
			</h2>

			{history.length === 0 && (
				<div className="text-sipcha-500 italic text-center py-10">
					No mission history found.
				</div>
			)}

			{history.map((game) => {
				const isExpanded = expandedId === game.id;
				// Convert submissions object to array for display
				const submissionsList = game.submissions
					? Object.values(game.submissions).sort(
							(a, b) => b.totalScore - a.totalScore
					  )
					: [];

				const topScore =
					submissionsList.length > 0 ? submissionsList[0].totalScore : 0;
				const topTeam =
					submissionsList.length > 0 ? submissionsList[0].teamName : "N/A";

				return (
					<div
						key={game.id}
						className={`rounded-xl border transition-all duration-300 overflow-hidden ${
							isExpanded
								? "bg-sipcha-800/60 border-gold/50"
								: "bg-sipcha-900/40 border-sipcha-700 hover:border-sipcha-500"
						}`}>
						<div
							onClick={() => toggleExpand(game.id)}
							className="p-4 cursor-pointer flex flex-col md:flex-row justify-between items-center gap-4">
							<div className="flex items-center gap-4">
								<div className="p-3 bg-black/30 rounded-lg border border-white/5">
									<Calendar size={18} className="text-sipcha-400" />
								</div>
								<div>
									<div className="text-xs text-sipcha-400 font-bold uppercase tracking-wider">
										{formatDate(game.timestamp)}
									</div>
									<div className="font-bold text-white text-lg">
										{game.caseTitle || "Unknown Mission"}
									</div>
								</div>
							</div>

							<div className="flex items-center gap-6">
								<div className="text-right hidden md:block">
									<div className="text-[10px] text-sipcha-500 uppercase font-bold">
										Top Performance
									</div>
									<div className="text-gold font-mono font-bold">
										{topTeam} ({topScore} pts)
									</div>
								</div>
								<ChevronDown
									className={`text-sipcha-500 transition-transform ${
										isExpanded ? "rotate-180" : ""
									}`}
								/>
							</div>
						</div>

						{isExpanded && (
							<div className="border-t border-white/10 bg-black/20 p-4">
								<table className="w-full text-left text-sm">
									<thead>
										<tr className="text-sipcha-500 border-b border-white/5">
											<th className="pb-2 font-bold uppercase text-[10px]">
												Rank
											</th>
											<th className="pb-2 font-bold uppercase text-[10px]">
												Team
											</th>
											<th className="pb-2 font-bold uppercase text-[10px] text-right">
												Score
											</th>
										</tr>
									</thead>
									<tbody>
										{submissionsList.map((sub, idx) => (
											<tr
												key={idx}
												className="border-b border-white/5 last:border-0 hover:bg-white/5">
												<td className="py-2 pl-2 font-mono text-sipcha-400">
													#{idx + 1}
												</td>
												<td className="py-2 font-bold text-white">
													{sub.teamName}
												</td>
												<td className="py-2 pr-2 text-right font-mono text-gold">
													{sub.totalScore}
												</td>
											</tr>
										))}
										{submissionsList.length === 0 && (
											<tr>
												<td
													colSpan={3}
													className="py-4 text-center text-sipcha-600 italic">
													No submissions recorded for this mission.
												</td>
											</tr>
										)}
									</tbody>
								</table>
							</div>
						)}
					</div>
				);
			})}
		</div>
	);
};

export default GameHistory;
