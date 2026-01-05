"use client";

import { useEffect, useState } from "react";
import { QuizProvider, useQuiz } from "@/context/QuizContext";
import { db } from "@/lib/firebase";
import { ref, onValue, update } from "firebase/database";
import { ShieldCheck } from "lucide-react";

// Import Custom Components
import LoginScreen from "@/components/user/LoginScreen";
import SecureClueDisplay from "@/components/user/ClueDisplay";
import QuestionForm from "@/components/user/QuestionForm";
import LoadingScreen from "@/components/user/LoadingScreen";
import WaitingScreen from "@/components/user/WaitingScreen";
import FinishedScreen from "@/components/user/FinishedScreen";
import ParticipantHeader from "@/components/user/ParticipantHeader";
import PausedScreen from "@/components/user/PausedScreen";
import BonusScreen from "@/components/user/BonusScreen";

function ParticipantView() {
	const { session, elapsedTime, user, logoutUser, loading } = useQuiz();

	// --- STATE ---
	const [myResult, setMyResult] = useState(null);
	const [teamData, setTeamData] = useState(null);
	const [isProcessingBonus, setIsProcessingBonus] = useState(false);

	// --- 1. SUBMISSION LISTENER ---
	useEffect(() => {
		setMyResult(null);

		if (!user || !session?.currentCaseId) return;

		const mySubRef = ref(db, `submissions/${session.currentCaseId}/${user.id}`);

		const unsub = onValue(mySubRef, (snapshot) => {
			const data = snapshot.val();
			if (data) {
				setMyResult(data);
			} else {
				setMyResult(null);
			}
		});

		return () => {
			unsub();
			setMyResult(null);
		};
	}, [user, session?.currentCaseId]);

	// --- 2. TEAM DATA LISTENER ---
	useEffect(() => {
		if (!user) return;
		const teamRef = ref(db, `teams/${user.id}`);
		const unsub = onValue(teamRef, (snapshot) => {
			if (snapshot.exists()) setTeamData(snapshot.val());
		});
		return () => unsub();
	}, [user]);

	// --- RENDER GATES ---
	if (loading || session === undefined) return <LoadingScreen />;
	if (!user) return <LoginScreen />;

	const isFinished = session?.config?.mission_status === "FINISHED";

	// Decide whether this team is allowed to use the Perfect Score steal privilege.
	// Adjust this condition to match your result schema.
	const canStealSpecialPrivilege = myResult?.canStealSpecialPrivilege === true;

	if (isFinished) {
		return (
			<FinishedScreen
				score={myResult?.totalScore || 0}
				canStealSpecialPrivilege={canStealSpecialPrivilege}
			/>
		);
	}

	const isWaiting =
		session?.config?.mission_status === "WAITING" ||
		session?.gameState === "WAITING";
	if (isWaiting) return <WaitingScreen teamName={user.teamName} />;

	// --- BONUS SCREEN LOGIC ---
	const showBonusScreen =
		session?.gameState === "ACTIVE" &&
		teamData?.is_bonus_active === true &&
		!myResult?.bonusChoiceMade;

	const handleBonusDecision = async (decision) => {
		if (!user || !session?.currentCaseId) return;
		setIsProcessingBonus(true);

		try {
			const submissionRef = ref(
				db,
				`submissions/${session.currentCaseId}/${user.id}`
			);
			await update(submissionRef, {
				bonusChoiceMade: true,
				bonusApplied: decision === "ACTIVATE",
				teamName: user.teamName,
			});

			if (decision === "ACTIVATE") {
				const teamRef = ref(db, `teams/${user.id}`);
				await update(teamRef, { is_bonus_active: false });
			}
		} catch (error) {
			console.error("Error updating bonus decision:", error);
			alert("Failed to process bonus. Please try again.");
		} finally {
			setIsProcessingBonus(false);
		}
	};

	if (showBonusScreen) {
		return (
			<BonusScreen
				onActivate={() => handleBonusDecision("ACTIVATE")}
				onSkip={() => handleBonusDecision("SKIP")}
				isProcessing={isProcessingBonus}
			/>
		);
	}

	// --- MAIN GAME VIEW ---
	const isPaused = session?.gameState === "PAUSED";

	return (
		<main className="min-h-screen bg-bronze-gradient text-white font-sans selection:bg-sipcha-500 selection:text-white pb-20 relative">
			{isPaused && <PausedScreen />}

			<ParticipantHeader
				user={user}
				elapsedTime={elapsedTime}
				logoutUser={logoutUser}
			/>

			<div className="max-w-7xl mx-auto px-4 mt-8">
				{/* Score Notification */}
				{myResult?.isGraded && (
					<div className="mb-6 bg-gradient-to-r from-green-950/90 to-sipcha-900 border border-green-500/50 p-6 rounded-xl flex justify-between items-center shadow-[0_0_25px_rgba(34,197,94,0.15)] animate-fade-in relative overflow-hidden group">
						<div className="absolute inset-0 bg-[url('/noise.png')] opacity-5" />
						<div className="relative z-10">
							<h3 className="font-bold text-green-400 uppercase tracking-widest text-sm flex items-center gap-2 mb-1">
								<ShieldCheck size={18} /> Evaluation Complete
							</h3>
							<p className="text-xs text-green-200/70 font-mono">
								Protocol verified by Mission Command.
							</p>
						</div>
						<div className="text-right relative z-10">
							<span className="block text-4xl font-black text-white drop-shadow-md">
								{myResult.totalScore}
							</span>
							<span className="text-[10px] text-green-400 font-bold uppercase tracking-[0.2em]">
								Points
							</span>
						</div>
					</div>
				)}

				{/* Game Grid */}
				<div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
					{/* LEFT COL: CLUES */}
					<div className="lg:col-span-7 space-y-6">
						<div className="flex items-center gap-2 mb-4 border-b border-sipcha-700 pb-2">
							<span className="text-gold text-lg shadow-gold-glow">✦</span>
							<h2 className="text-xl font-bold uppercase tracking-wider text-sipcha-100">
								Intelligence Feed
							</h2>
						</div>
						<SecureClueDisplay />
					</div>

					{/* RIGHT COL: QUESTIONS */}
					<div className="lg:col-span-5">
						<div className="sticky top-28">
							<QuestionForm isBonusActive={myResult?.bonusApplied} />
						</div>
					</div>
				</div>
			</div>
		</main>
	);
}

export default function Home() {
	return (
		<QuizProvider>
			<ParticipantView />
		</QuizProvider>
	);
}
