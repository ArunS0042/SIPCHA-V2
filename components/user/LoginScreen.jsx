"use client";
import { useState, useEffect } from "react";
import { useQuiz } from "@/context/QuizContext";
import WaitingScreen from "./WaitingScreen";
import {
	ref,
	get,
	query,
	orderByChild,
	equalTo,
	update,
	onValue,
} from "firebase/database";
import { db } from "@/lib/firebase";

export default function LoginScreen() {
	const { registerUser, user } = useQuiz();
	const [teamName, setTeamName] = useState("");
	const [isLoading, setIsLoading] = useState(false);
	const [error, setError] = useState("");
	const [isGameActive, setIsGameActive] = useState(false);
	const [hasLoggedIn, setHasLoggedIn] = useState(false);

	useEffect(() => {
		const gameRef = ref(db, "config/is_game_active");
		const unsubscribe = onValue(gameRef, (snapshot) => {
			setIsGameActive(snapshot.val());
		});
		return () => unsubscribe();
	}, []);

	const handleSubmit = async (e) => {
		e.preventDefault();
		const cleanedName = teamName.trim();
		if (!cleanedName) return;

		setIsLoading(true);
		setError("");

		try {
			const dbRef = ref(db, "teams");
			const snapshot = await get(dbRef);

			if (snapshot.exists()) {
				const teamsData = snapshot.val();

				console.log("User typed:", cleanedName);
				console.log("Database data:", teamsData);
				const teamKey = Object.keys(teamsData).find((key) => {
					const team = teamsData[key];
					const dbName = team.real_name || team.search_name || ""; // Fallback
					return dbName.toLowerCase() === cleanedName.toLowerCase();
				});

				if (teamKey) {
					const foundTeam = teamsData[teamKey];

					// Update Login Status
					await update(ref(db, `teams/${teamKey}`), {
						is_logged_in: true,
					});

					registerUser(foundTeam.real_name);
					setHasLoggedIn(true);
				} else {
					console.warn("No match found for:", cleanedName);
					setError("Access Denied: Team name not found.");
					setIsLoading(false);
				}
			} else {
				console.error("Database 'teams' node is empty!");
				setError("System Error: No teams database found.");
				setIsLoading(false);
			}
		} catch (err) {
			console.error("Firebase Error:", err);
			setError("Connection Error.");
			setIsLoading(false);
		}
	};

	if (hasLoggedIn && !isGameActive) {
		return <WaitingScreen />;
	}

	if (hasLoggedIn && isGameActive) {
		return null;
	}

	return (
		<div className="min-h-screen bg-bronze-gradient flex items-center justify-center p-4">
			<div className="w-full max-w-md bg-sipcha-900/80 backdrop-blur-md border border-sipcha-500/30 p-8 rounded-2xl shadow-glass relative overflow-hidden">
				<div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-gold to-transparent opacity-50"></div>

				<div className="text-center mb-8">
					<div className="inline-block p-4 rounded-full bg-gold-shine mb-4 shadow-glow">
						<span className="text-3xl">🛡️</span>
					</div>
					<h1 className="text-3xl font-black text-white tracking-tighter uppercase italic">
						Sipcha<span className="text-gold">Secure</span>
					</h1>
					<p className="text-sipcha-400 text-xs uppercase tracking-widest mt-2">
						Identity Verification Required
					</p>
				</div>

				<form onSubmit={handleSubmit} className="space-y-6">
					<div className="space-y-2">
						<label className="text-xs font-bold text-sipcha-300 uppercase tracking-widest ml-1">
							Team Designation
						</label>
						<input
							type="text"
							value={teamName}
							onChange={(e) => {
								setTeamName(e.target.value);
								setError("");
							}}
							disabled={isLoading}
							className={`w-full bg-black/40 border text-white p-4 rounded-lg focus:border-gold focus:ring-1 focus:ring-gold/50 outline-none transition-all placeholder-sipcha-700 text-center font-bold text-lg uppercase tracking-wide
                                ${
																	error ? "border-red-500" : "border-sipcha-700"
																} 
                            `}
							placeholder="E.g. Red Dragons"
							autoFocus
						/>
						{error && (
							<p className="text-red-500 text-xs font-bold text-center uppercase animate-pulse">
								{error}
							</p>
						)}
					</div>

					<button
						type="submit"
						disabled={!teamName.trim() || isLoading}
						className="w-full bg-gold-shine text-sipcha-900 font-black py-4 rounded-lg shadow-lg hover:scale-[1.02] active:scale-95 transition-all uppercase tracking-[0.2em] flex justify-center items-center gap-2">
						{isLoading ? "Verifying..." : "Authenticate"}
					</button>
				</form>
			</div>
		</div>
	);
}
