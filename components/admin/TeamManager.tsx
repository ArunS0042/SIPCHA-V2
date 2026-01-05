// @/components/admin/TeamManager.jsx
"use client";

import React, { useState, useEffect, useMemo } from "react";
import { db } from "@/lib/firebase";
import {
	ref,
	onValue,
	push,
	update,
	query,
	orderByChild,
} from "firebase/database";
import { Zap, ShieldCheck, AlertTriangle } from "lucide-react";
import { useQuiz } from "@/context/QuizContext";

interface TeamData {
	id: string;
	real_name: string;
	search_name: string;
	score: number;
	challenges: string;
	is_bonus_active: boolean;
	is_logged_in: boolean;

	// Optional if you later store it on the team node
	challenge_count?: number;
}

const TeamManager: React.FC = () => {
	const { session } = useQuiz();
	const [teams, setTeams] = useState<TeamData[]>([]);
	const [isGameActive, setIsGameActive] = useState(false);

	const [roundBonusUsage, setRoundBonusUsage] = useState<
		Record<string, boolean>
	>({});

	// teams that have at least one challenge record for the current case
	const [challengeFlags, setChallengeFlags] = useState<Record<string, boolean>>(
		{}
	);

	const currentCaseId = useMemo(
		() => session?.currentCaseId || session?.config?.current_case_id || null,
		[session]
	);

	const [editingId, setEditingId] = useState<string | null>(null);
	const [editForm, setEditForm] = useState<TeamData | null>(null);
	const [showAddForm, setShowAddForm] = useState(false);
	const [newTeam, setNewTeam] = useState({
		name: "",
		score: 0,
		adv: "",
		chal: "",
	});

	// --- LISTENERS ---
	useEffect(() => {
		const teamsRef = query(ref(db, "teams"), orderByChild("score"));
		const unsubscribeTeams = onValue(teamsRef, (snapshot) => {
			const data = snapshot.val();
			if (data) {
				const loadedTeams = Object.keys(data).map((key) => ({
					id: key,
					...data[key],
					is_bonus_active: data[key].is_bonus_active || false,
					is_logged_in: data[key].is_logged_in || false,
					challenge_count: data[key].challenge_count || 0,
				}));
				loadedTeams.reverse();
				setTeams(loadedTeams);
			} else {
				setTeams([]);
			}
		});

		const gameRef = ref(db, "config/is_game_active");
		const unsubscribeGame = onValue(gameRef, (snapshot) => {
			setIsGameActive(snapshot.val() || false);
		});

		return () => {
			unsubscribeTeams();
			unsubscribeGame();
		};
	}, []);

	// --- BONUS USAGE LISTENER ---
	useEffect(() => {
		if (!currentCaseId) {
			setRoundBonusUsage({});
			return;
		}

		const subRef = ref(db, `submissions/${currentCaseId}`);
		const unsub = onValue(subRef, (snapshot) => {
			const data = snapshot.val();
			const usageMap: Record<string, boolean> = {};
			if (data) {
				Object.entries(data).forEach(([teamId, sub]: [string, any]) => {
					if (sub.bonusApplied) usageMap[teamId] = true;
				});
			}
			setRoundBonusUsage(usageMap);
		});

		return () => unsub();
	}, [currentCaseId]);

	// --- CHALLENGE LISTENER ---
	useEffect(() => {
		if (!currentCaseId) {
			setChallengeFlags({});
			return;
		}

		const chRef = ref(db, `challenges/${currentCaseId}`);
		const unsub = onValue(chRef, (snapshot) => {
			const data = snapshot.val();
			const flags: Record<string, boolean> = {};

			// challenges/{caseId}/{teamId}/{pushId}
			if (data) {
				Object.keys(data).forEach((teamId) => {
					flags[teamId] = true;
				});
			}
			setChallengeFlags(flags);
		});

		return () => unsub();
	}, [currentCaseId]);

	// --- ACTIONS ---
	const toggleBonusActive = async (team: TeamData) => {
		const teamRef = ref(db, `teams/${team.id}`);
		await update(teamRef, { is_bonus_active: !team.is_bonus_active });
	};

	const handleSave = async () => {
		if (!editForm || !editingId) return;
		const teamRef = ref(db, `teams/${editingId}`);
		await update(teamRef, {
			score: Number(editForm.score),
			challenges: editForm.challenges,
			real_name: editForm.real_name,
			search_name: editForm.real_name.toLowerCase(),
		});
		setEditingId(null);
	};

	const handleAdd = async () => {
		if (!newTeam.name) return;
		const teamsRef = ref(db, "teams");
		await push(teamsRef, {
			real_name: newTeam.name,
			search_name: newTeam.name.toLowerCase(),
			score: Number(newTeam.score),
			challenges: newTeam.chal,
			is_bonus_active: true,
			is_logged_in: false,
			challenge_count: 0,
		});
		setShowAddForm(false);
		setNewTeam({ name: "", score: 0, adv: "", chal: "" });
	};

	return (
		<div className="min-h-screen p-8 font-sans text-white">
			<div className="max-w-7xl mx-auto">
				{/* HEADER */}
				<div className="flex flex-col xl:flex-row justify-between items-center mb-10 border-b border-sipcha-500/30 pb-6 gap-6">
					<div className="flex items-center gap-3">
						<div className="p-3 rounded-full bg-gold-shine shadow-glow">
							<span className="text-2xl">🏆</span>
						</div>
						<div>
							<h1 className="text-3xl font-black tracking-tighter uppercase italic">
								Tournament <span className="text-gold">Manager</span>
							</h1>

							<div className="flex items-center gap-2 mt-1">
								<span
									className={`h-2 w-2 rounded-full ${
										isGameActive
											? "bg-green-500 shadow-[0_0_10px_#0f0] animate-pulse"
											: "bg-red-500"
									}`}
								/>
								<span className="text-xs uppercase tracking-widest text-sipcha-300">
									System Status: {isGameActive ? "LIVE" : "WAITING"}
								</span>
							</div>
						</div>
					</div>

					<div className="flex gap-4">
						<button
							onClick={() => setShowAddForm(!showAddForm)}
							className="px-6 py-3 rounded-lg font-bold uppercase tracking-wider transition-all bg-sipcha-800 border border-gold/30 hover:bg-sipcha-700 text-gold shadow-lg hover:shadow-gold/20">
							{showAddForm ? "Cancel" : "+ Register Team"}
						</button>
					</div>
				</div>

				{/* ADD FORM */}
				{showAddForm && (
					<div className="bg-sipcha-900/90 border border-gold/30 p-8 rounded-2xl shadow-glass mb-10 animate-fade-in-down">
						<h3 className="text-xl font-bold text-gold uppercase mb-4">
							Register Team
						</h3>
						<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
							<input
								className="bg-black/40 border border-sipcha-600 text-white p-3 rounded focus:border-gold outline-none transition-colors"
								placeholder="Team Name"
								value={newTeam.name}
								onChange={(e) =>
									setNewTeam({ ...newTeam, name: e.target.value })
								}
							/>
							<input
								className="bg-black/40 border border-sipcha-600 text-white p-3 rounded focus:border-gold outline-none transition-colors"
								type="number"
								placeholder="Score"
								value={newTeam.score}
								onChange={(e) =>
									setNewTeam({ ...newTeam, score: Number(e.target.value) })
								}
							/>
						</div>
						<button
							onClick={handleAdd}
							className="mt-4 w-full bg-gold text-black font-bold py-3 rounded uppercase hover:bg-white transition-colors">
							Confirm Registration
						</button>
					</div>
				)}

				{/* TEAMS GRID */}
				<div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
					{teams.map((team) => {
						const isBonusInUse = roundBonusUsage[team.id];
						const isChallenged = challengeFlags[team.id];

						return (
							<div
								key={team.id}
								className={`
                  relative p-6 rounded-2xl border backdrop-blur-md transition-all duration-300 group
                  ${
										team.is_logged_in
											? "bg-sipcha-900/80"
											: "bg-sipcha-900/40 opacity-70 hover:opacity-100"
									}
                  ${
										isChallenged
											? "border-red-500/70 shadow-[0_0_28px_rgba(239,68,68,0.22)]"
											: team.is_logged_in
											? "border-green-500/50 shadow-[0_0_15px_rgba(0,255,0,0.1)]"
											: "border-sipcha-500/30"
									}
                  ${
										isBonusInUse
											? "ring-2 ring-purple-500 shadow-[0_0_30px_rgba(168,85,247,0.3)]"
											: ""
									}
                `}>
								{/* OPTIONAL: Left red accent bar when challenged */}
								{isChallenged && (
									<div className="absolute left-0 top-0 h-full w-1.5 bg-gradient-to-b from-red-400 to-red-700 opacity-80" />
								)}

								{/* Bonus Active badge stays on top */}
								{isBonusInUse && (
									<div className="absolute -top-3 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1 bg-purple-600 text-white px-4 py-1 rounded-full shadow-[0_0_20px_rgba(168,85,247,0.6)] animate-pulse border border-purple-300">
										<Zap size={14} fill="currentColor" />
										<span className="text-[10px] font-black uppercase tracking-widest whitespace-nowrap">
											Bonus Active
										</span>
									</div>
								)}

								{/* Login indicator (top-right) */}
								<div className="absolute top-4 right-4 flex items-center gap-2 bg-black/40 px-3 py-1 rounded-full border border-white/10">
									<div
										className={`h-2 w-2 rounded-full ${
											team.is_logged_in
												? "bg-green-400 animate-ping"
												: "bg-gray-600"
										}`}
									/>
									<span
										className={`text-[10px] font-bold uppercase tracking-widest ${
											team.is_logged_in ? "text-green-400" : "text-gray-500"
										}`}>
										{team.is_logged_in ? "Online" : "Offline"}
									</span>
								</div>

								{/* MOVED: Challenge mark is now inside the card body (no overlap) */}
								<div className="mt-6 mb-2 pl-2">
									<h2 className="text-xl font-black text-white uppercase tracking-tight group-hover:text-gold transition-colors">
										{team.real_name}
									</h2>

									<div className="flex items-end justify-between gap-3 mt-1">
										<div className="text-4xl font-mono text-gold font-bold tracking-tighter">
											{team.score}{" "}
											<span className="text-sm text-sipcha-500 font-sans tracking-normal font-medium">
												pts
											</span>
										</div>

										{isChallenged && (
											<div className="flex items-center gap-2 bg-red-500/15 border border-red-500/40 text-red-200 px-3 py-1.5 rounded-full shadow-[0_0_18px_rgba(239,68,68,0.18)]">
												<AlertTriangle size={14} className="text-red-300" />
												<span className="text-[10px] font-black uppercase tracking-widest">
													Challenged
													{team.challenge_count
														? ` (${team.challenge_count})`
														: ""}
												</span>
											</div>
										)}
									</div>
								</div>

								{/* Bonus Status */}
								<div
									className={`p-3 rounded-lg border mb-4 transition-colors ${
										team.is_bonus_active
											? "border-gold/30 bg-gold/10"
											: "border-white/5 bg-black/20"
									}`}>
									<div className="flex justify-between items-center mb-2">
										<span
											className={`text-[10px] font-bold uppercase tracking-widest ${
												team.is_bonus_active ? "text-gold" : "text-sipcha-500"
											}`}>
											Bonus Card Status
										</span>
										<button
											onClick={() => toggleBonusActive(team)}
											className={`h-5 w-9 rounded-full relative transition-all shadow-inner ${
												team.is_bonus_active ? "bg-gold" : "bg-gray-800"
											}`}>
											<span
												className={`absolute top-1 left-1 h-3 w-3 rounded-full bg-white transition-transform shadow-sm ${
													team.is_bonus_active
														? "translate-x-4"
														: "translate-x-0"
												}`}
											/>
										</button>
									</div>

									<div className="text-xs text-sipcha-300 line-clamp-2 min-h-[1.5em] flex items-center gap-2">
										{team.is_bonus_active ? (
											<>
												<ShieldCheck size={12} className="text-green-400" />
												<span>Available for use</span>
											</>
										) : (
											<span className="opacity-50 italic">Card consumed</span>
										)}
									</div>
								</div>

								<button
									onClick={() => {
										setEditingId(team.id);
										setEditForm({ ...team });
									}}
									className="w-full text-center text-xs text-sipcha-500 hover:text-white hover:bg-sipcha-800/50 uppercase font-bold py-3 rounded-lg border border-transparent hover:border-sipcha-600 transition-all tracking-widest">
									Edit Team Data
								</button>
							</div>
						);
					})}
				</div>
			</div>
		</div>
	);
};

export default TeamManager;
