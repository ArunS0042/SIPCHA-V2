"use client";
import React, { useState, useEffect, useRef } from "react";
import {
	Play,
	Square,
	Zap,
	Trash2,
	ChevronDown,
	FolderOpen,
	Loader2,
} from "lucide-react";
import { db } from "@/lib/firebase";
import { ref, update, set, get, onValue, push } from "firebase/database";

const MissionControl = () => {
	// Timer State
	const [displayTime, setDisplayTime] = useState("00:00");
	const [config, setConfig] = useState({
		is_game_active: false,
		game_paused: false,
		start_time: 0,
		pause_start_time: 0,
		current_case_id: "",
		mission_status: "WAITING",
	});

	// Case Management State
	const [caseList, setCaseList] = useState([]);
	const [selectedCase, setSelectedCase] = useState(null);
	const [isDropdownOpen, setIsDropdownOpen] = useState(false);
	const [isLoadingCases, setIsLoadingCases] = useState(true);

	// UI State
	const [isProcessing, setIsProcessing] = useState(false);
	const dropdownRef = useRef(null);

	// 1. Fetch Config & Cases
	useEffect(() => {
		const unsubConfig = onValue(ref(db, "config"), (snapshot) => {
			if (snapshot.exists()) setConfig(snapshot.val());
		});

		const fetchCases = async () => {
			try {
				const snapshot = await get(ref(db, "cases"));
				if (snapshot.exists()) {
					const data = snapshot.val();
					const list = Object.keys(data).map((key) => ({
						id: key,
						title: data[key].title || "Unknown Case",
					}));
					setCaseList(list);
					if (list.length > 0) setSelectedCase(list[0]);
				}
			} catch (error) {
				console.error("Error fetching cases:", error);
			} finally {
				setIsLoadingCases(false);
			}
		};

		fetchCases();

		const handleClickOutside = (event) => {
			if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
				setIsDropdownOpen(false);
			}
		};
		document.addEventListener("mousedown", handleClickOutside);

		return () => {
			unsubConfig();
			document.removeEventListener("mousedown", handleClickOutside);
		};
	}, []);

	// 2. Timer Logic
	useEffect(() => {
		let interval;
		if (
			config.mission_status === "ACTIVE" &&
			!config.game_paused &&
			config.start_time
		) {
			interval = setInterval(() => {
				const seconds = Math.floor((Date.now() - config.start_time) / 1000);
				const safeSeconds = seconds < 0 ? 0 : seconds;
				const mins = Math.floor(safeSeconds / 60)
					.toString()
					.padStart(2, "0");
				const secs = (safeSeconds % 60).toString().padStart(2, "0");
				setDisplayTime(`${mins}:${secs}`);
			}, 1000);
		} else if (config.mission_status !== "ACTIVE") {
			setDisplayTime("00:00");
		}
		return () => clearInterval(interval);
	}, [config]);

	// --- ACTIONS ---

	// --- UPDATED: HANDLE START (Archives Old Data -> Clears Board -> Starts New) ---
	const handleStart = async () => {
		if (!selectedCase) return alert("Please select a mission case first.");

		// Optional: Warn if overwriting an active game, but usually this is called from FINISHED/WAITING
		if (config.mission_status === "ACTIVE") {
			if (
				!confirm(
					"Mission is currently ACTIVE. Restarting will wipe current progress. Continue?"
				)
			)
				return;
		}

		setIsProcessing(true);
		try {
			// 1. ARCHIVE PREVIOUS DATA (If any exists)
			// We fetch the *entire* submissions node to safeguard history
			const allSubmissionsSnap = await get(ref(db, "submissions"));

			if (allSubmissionsSnap.exists()) {
				// If there was a previous case active, let's log it
				// We use the 'current_case_id' from config to know what we are archiving
				const oldCaseId = config.current_case_id;
				const oldData = allSubmissionsSnap.val()[oldCaseId];

				if (oldData) {
					const historyEntry = {
						timestamp: Date.now(),
						caseId: oldCaseId,
						caseTitle: "Previous Mission", // You could fetch title if needed, but ID is sufficient
						submissions: oldData,
					};
					await push(ref(db, "history"), historyEntry);
					console.log("📁 Previous mission data archived.");
				}
			}

			// 2. WIPE SUBMISSIONS (Clear the board for the new round)
			await set(ref(db, "submissions"), null);
			console.log("🧹 Board cleared for new mission.");

			// 3. START NEW MISSION
			await update(ref(db, "config"), {
				is_game_active: true,
				mission_status: "ACTIVE",
				game_paused: false,
				current_case_id: selectedCase.id,
				start_time: Date.now(),
				pause_start_time: null,
			});
		} catch (error) {
			console.error("Start Error:", error);
			alert("Failed to start mission.");
		} finally {
			setIsProcessing(false);
		}
	};

	const handleTogglePause = async () => {
		if (config.mission_status !== "ACTIVE") return;
		try {
			if (config.game_paused) {
				const pauseDuration =
					Date.now() - (config.pause_start_time || Date.now());
				const newStartTime = (config.start_time || Date.now()) + pauseDuration;
				await update(ref(db, "config"), {
					game_paused: false,
					start_time: newStartTime,
					pause_start_time: null,
				});
			} else {
				await update(ref(db, "config"), {
					game_paused: true,
					pause_start_time: Date.now(),
				});
			}
		} catch (error) {
			console.error(error);
		}
	};

	// --- UPDATED: HANDLE STOP (Just Sets Flag, NO Deletion) ---
	const handleStop = async () => {
		setIsProcessing(true);
		try {
			// ONLY update status. Data remains visible.
			const updates = {};
			updates["config/is_game_active"] = false;
			updates["config/mission_status"] = "FINISHED";
			updates["config/game_paused"] = true;

			await update(ref(db), updates);
		} catch (error) {
			console.error("Error terminating mission:", error);
		} finally {
			setIsProcessing(false);
		}
	};

	const handleForceReset = async () => {
		const input = prompt(
			"🚨 RESET TO WAITING ROOM: Type 'RESET' to archive data, wipe scores, and return to lobby:"
		);
		if (input !== "RESET") return;

		setIsProcessing(true);
		try {
			// Archive before wipe
			const allSubmissionsSnap = await get(ref(db, "submissions"));
			if (allSubmissionsSnap.exists()) {
				await push(ref(db, "history"), {
					timestamp: Date.now(),
					type: "FORCE_RESET",
					data: allSubmissionsSnap.val(),
				});
			}

			await update(ref(db, "config"), {
				is_game_active: false,
				mission_status: "WAITING",
				game_paused: false,
				start_time: 0,
			});
			await set(ref(db, "submissions"), null);

			// Also reset Team Scores for a full system reset
			const teamsSnapshot = await get(ref(db, "teams"));
			if (teamsSnapshot.exists()) {
				const updates = {};
				Object.keys(teamsSnapshot.val()).forEach((teamId) => {
					updates[`teams/${teamId}/score`] = 0;
					updates[`teams/${teamId}/is_logged_in`] = false;
					updates[`teams/${teamId}/is_bonus_active`] = true;
				});
				await update(ref(db), updates);
			}
			alert("✅ SYSTEM RESET COMPLETE");
		} finally {
			setIsProcessing(false);
		}
	};

	return (
		<div className="bg-sipcha-900/80 backdrop-blur-md border border-sipcha-500/30 rounded-2xl p-8 shadow-glass relative overflow-visible group">
			<div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-gold to-transparent opacity-50 group-hover:opacity-100 transition-opacity"></div>

			{/* 1. TOP ROW: DROPDOWN SELECTOR */}
			<div className="relative z-50 mb-8" ref={dropdownRef}>
				<button
					onClick={() => !isProcessing && setIsDropdownOpen(!isDropdownOpen)}
					className="w-full bg-sipcha-900 border border-sipcha-600 hover:border-gold/50 text-white p-4 rounded-lg flex items-center justify-between transition-all group shadow-lg">
					<div className="flex items-center gap-4">
						<div className="p-2 bg-black/40 rounded border border-sipcha-700 group-hover:border-gold/30">
							{isLoadingCases ? (
								<Loader2 size={18} className="animate-spin text-gold" />
							) : (
								<FolderOpen size={18} className="text-gold" />
							)}
						</div>
						<div className="text-left">
							<div className="text-[10px] text-sipcha-400 uppercase font-bold tracking-widest mb-0.5">
								Target Mission Protocol
							</div>
							<div className="font-bold text-lg leading-none">
								{isLoadingCases
									? "Accessing Database..."
									: selectedCase?.title || "Select Case"}
							</div>
						</div>
					</div>
					<ChevronDown
						size={20}
						className={`text-sipcha-500 transition-transform ${
							isDropdownOpen ? "rotate-180" : ""
						}`}
					/>
				</button>

				{isDropdownOpen && !isLoadingCases && (
					<div className="absolute top-full left-0 right-0 mt-2 bg-sipcha-900/95 backdrop-blur-xl border border-gold/30 rounded-lg shadow-2xl z-50 max-h-60 overflow-y-auto animate-in fade-in slide-in-from-top-2">
						{caseList.map((c) => (
							<button
								key={c.id}
								onClick={() => {
									setSelectedCase(c);
									setIsDropdownOpen(false);
								}}
								className={`w-full text-left px-4 py-4 border-b border-white/5 last:border-0 hover:bg-gold/10 transition-colors flex items-center gap-3 ${
									selectedCase?.id === c.id ? "bg-gold/5" : ""
								}`}>
								<div
									className={`w-2 h-2 rounded-full ${
										selectedCase?.id === c.id
											? "bg-gold shadow-[0_0_8px_gold]"
											: "bg-sipcha-700"
									}`}></div>
								<span
									className={`text-sm font-medium ${
										selectedCase?.id === c.id ? "text-white" : "text-sipcha-300"
									}`}>
									{c.title}
								</span>
							</button>
						))}
					</div>
				)}
			</div>

			{/* 2. BOTTOM ROW: STATS & ACTION BUTTONS */}
			<div className="flex flex-col xl:flex-row gap-8 items-center justify-between relative z-10">
				{/* STATUS */}
				<div className="flex flex-col md:flex-row items-center gap-8 w-full xl:w-auto">
					<div className="text-center md:text-left">
						<div className="flex items-center gap-2 mb-2">
							<Zap className="text-gold" size={24} />
							<h2 className="text-xl font-bold text-white uppercase tracking-widest">
								Status
							</h2>
						</div>
						<div
							className={`px-4 py-1.5 rounded-full border inline-flex items-center gap-3 ${
								config.mission_status === "ACTIVE"
									? config.game_paused
										? "bg-yellow-900/40 border-yellow-500/50 text-yellow-400"
										: "bg-green-900/40 border-green-500/50 text-green-400 shadow-[0_0_15px_rgba(74,222,128,0.2)]"
									: config.mission_status === "FINISHED"
									? "bg-blue-900/40 border-blue-500/50 text-blue-400"
									: "bg-red-900/40 border-red-500/50 text-red-400"
							}`}>
							<div
								className={`w-2.5 h-2.5 rounded-full ${
									config.mission_status === "ACTIVE"
										? config.game_paused
											? "bg-yellow-500"
											: "bg-green-400 animate-pulse"
										: config.mission_status === "FINISHED"
										? "bg-blue-500"
										: "bg-red-500"
								}`}
							/>
							<span className="text-xs font-black uppercase tracking-[0.2em]">
								{config.mission_status === "ACTIVE"
									? config.game_paused
										? "HOLDING"
										: "ACTIVE"
									: config.mission_status === "FINISHED"
									? "COMPLETED"
									: "STANDBY"}
							</span>
						</div>
					</div>

					<div className="relative px-10 py-5 rounded-xl border shadow-inner min-w-[240px] text-center bg-black/60 border-sipcha-700">
						<div
							className={`text-6xl font-mono font-black tracking-tighter tabular-nums ${
								config.game_paused ? "text-yellow-500 opacity-80" : "text-gold"
							}`}>
							{displayTime}
						</div>
						<div className="text-[9px] text-sipcha-600 uppercase tracking-[0.4em] mt-2 font-bold">
							Operation Timer
						</div>
					</div>
				</div>

				{/* CONTROLS */}
				<div className="w-full xl:flex-1">
					{config.mission_status !== "ACTIVE" ? (
						<button
							onClick={handleStart}
							disabled={isProcessing || isLoadingCases}
							className="w-full bg-gradient-to-r from-gold to-yellow-600 text-sipcha-900 font-black py-6 rounded-lg shadow-glow hover:scale-[1.02] active:scale-95 transition-all uppercase tracking-widest flex items-center justify-center gap-2 text-lg">
							<Play size={24} fill="currentColor" />
							{config.mission_status === "FINISHED"
								? "Initialize Next Mission"
								: "Initialize Mission"}
						</button>
					) : (
						<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
							<button
								onClick={handleTogglePause}
								className="bg-yellow-500/10 border border-yellow-500/50 text-yellow-400 font-bold py-4 rounded-lg uppercase tracking-widest hover:bg-yellow-500/20">
								{config.game_paused ? "Resume Timer" : "Pause Timer"}
							</button>

							<button
								onClick={handleStop}
								disabled={isProcessing}
								className="bg-red-500/10 border border-red-500/50 text-red-400 font-bold py-4 rounded-lg uppercase tracking-widest hover:bg-red-500/20 flex items-center justify-center gap-2">
								<Square size={20} fill="currentColor" />
								Terminate
							</button>
						</div>
					)}
				</div>
			</div>

			<div className="mt-6 pt-4 border-t border-white/5 flex justify-end">
				<button
					onClick={handleForceReset}
					className="flex items-center gap-2 text-xs font-bold text-red-600 hover:text-red-400 transition-colors uppercase tracking-widest opacity-60 hover:opacity-100">
					<Trash2 size={12} /> Force System Reset
				</button>
			</div>
		</div>
	);
};

export default MissionControl;
