"use client";
import React, { createContext, useContext, useState, useEffect } from "react";
import { db } from "@/lib/firebase";
// --- FIX: Added 'update' to the imports list ---
import {
	ref,
	onValue,
	get,
	set,
	update, // <--- ADDED THIS
	query,
	orderByChild,
	equalTo,
	push,
} from "firebase/database";

const QuizContext = createContext();

export const QuizProvider = ({ children }) => {
	// UI State
	const [loading, setLoading] = useState(true);

	// User State
	const [user, setUser] = useState(null);

	// Session State
	const [session, setSession] = useState({
		gameState: "IDLE",
		currentCaseId: null,
		config: {},
	});

	// Timer State
	const [elapsedTime, setElapsedTime] = useState(0);

	// Internal Config State
	const [config, setConfig] = useState({
		is_game_active: false,
		mission_status: "WAITING",
		game_paused: false,
		start_time: 0,
		pause_start_time: 0,
		current_case_id: null,
	});

	// Current Case Data
	const [currentCase, setCurrentCase] = useState(null);

	// --- 1. INITIALIZE USER ---
	useEffect(() => {
		const storedUser = localStorage.getItem("sipcha_user");
		if (storedUser) {
			try {
				setUser(JSON.parse(storedUser));
			} catch (e) {
				console.error("Failed to parse user session");
				localStorage.removeItem("sipcha_user");
			}
		}
		setTimeout(() => setLoading(false), 500);
	}, []);

	// --- 2. SYNC CONFIG ---
	useEffect(() => {
		const configRef = ref(db, "config");
		const unsubscribe = onValue(configRef, (snapshot) => {
			if (snapshot.exists()) {
				const data = snapshot.val();
				setConfig(data);

				let computedState = "IDLE";
				if (data.mission_status === "FINISHED") {
					computedState = "FINISHED";
				} else if (data.mission_status === "WAITING") {
					computedState = "WAITING";
				} else if (data.is_game_active) {
					computedState = data.game_paused ? "PAUSED" : "ACTIVE";
				}

				setSession((prev) => ({
					...prev,
					config: data,
					currentCaseId: data.current_case_id,
					gameState: computedState,
				}));
			}
		});
		return () => unsubscribe();
	}, []);

	// --- 3. TIMER LOGIC ---
	useEffect(() => {
		let interval;
		const isActive =
			config.mission_status === "ACTIVE" || config.is_game_active;

		if (isActive && !config.game_paused && config.start_time) {
			const updateTimer = () => {
				const now = Date.now();
				const seconds = Math.floor((now - config.start_time) / 1000);
				setElapsedTime(seconds > 0 ? seconds : 0);
			};
			updateTimer();
			interval = setInterval(updateTimer, 1000);
		} else if (isActive && config.game_paused && config.pause_start_time) {
			const frozenTime = Math.floor(
				(config.pause_start_time - config.start_time) / 1000
			);
			setElapsedTime(frozenTime > 0 ? frozenTime : 0);
		} else {
			setElapsedTime(0);
		}

		return () => clearInterval(interval);
	}, [
		config.is_game_active,
		config.mission_status,
		config.game_paused,
		config.start_time,
		config.pause_start_time,
	]);

	// --- 4. FETCH CURRENT CASE DATA ---
	useEffect(() => {
		if (!config.current_case_id) {
			setCurrentCase(null);
			return;
		}
		const caseRef = ref(db, `cases/${config.current_case_id}`);
		const unsubscribe = onValue(caseRef, (snapshot) => {
			if (snapshot.exists()) {
				setCurrentCase({ id: config.current_case_id, ...snapshot.val() });
			}
		});
		return () => unsubscribe();
	}, [config.current_case_id]);

	// --- 5. AUTH ACTIONS (UPDATED) ---
	const registerUser = async (name) => {
		setLoading(true);
		try {
			const cleanName = name.trim();

			const teamQuery = query(
				ref(db, "teams"),
				orderByChild("search_name"),
				equalTo(cleanName.toLowerCase())
			);
			const snapshot = await get(teamQuery);

			if (snapshot.exists()) {
				const teamId = Object.keys(snapshot.val())[0];
				const teamData = snapshot.val()[teamId];

				// --- FIX: Map 'real_name' to 'teamName' ---
				const userData = {
					id: teamId,
					...teamData,
					// The App expects 'teamName', but DB has 'real_name'
					teamName: teamData.real_name || teamData.teamName || "Unknown Team",
				};

				await update(ref(db, `teams/${teamId}`), {
					is_logged_in: true,
				});

				setUser(userData);
				localStorage.setItem("sipcha_user", JSON.stringify(userData));
			} else {
				alert("Access Denied: Team not registered.");
			}
		} catch (error) {
			console.error("Login Error:", error);
			alert("An error occurred during login.");
		} finally {
			setLoading(false);
		}
	};

	const logoutUser = async () => {
		if (user?.id) {
			try {
				await update(ref(db, `teams/${user.id}`), {
					is_logged_in: false,
				});
			} catch (e) {
				console.error("Logout status update failed", e);
			}
		}
		setUser(null);
		localStorage.removeItem("sipcha_user");
	};

	return (
		<QuizContext.Provider
			value={{
				loading,
				user,
				registerUser,
				logoutUser,
				session,
				config,
				currentCase,
				elapsedTime,
			}}>
			{children}
		</QuizContext.Provider>
	);
};

export const useQuiz = () => useContext(QuizContext);
