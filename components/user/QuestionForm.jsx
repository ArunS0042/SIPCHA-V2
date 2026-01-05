"use client";
import { useState, useEffect } from "react";
import { useQuiz } from "@/context/QuizContext";
import { db } from "@/lib/firebase";
import { ref, update } from "firebase/database";
import {
	CheckCircle,
	Zap,
	Send,
	Lock,
	ChevronRight,
	Activity,
	Loader2,
} from "lucide-react";

export default function QuestionForm({ isBonusActive }) {
	const { currentCase, elapsedTime, session, user } = useQuiz();
	const [answers, setAnswers] = useState({});
	const [isLocked, setIsLocked] = useState(false);
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [focusedField, setFocusedField] = useState(null);

	// Safely access current mission status
	const missionStatus =
		session?.config?.mission_status ||
		(session?.isGameActive ? "ACTIVE" : "WAITING");

	const questionsList = currentCase?.questions
		? Object.entries(currentCase.questions).map(([key, value]) => ({
				id: key,
				...value,
		  }))
		: [];

	useEffect(() => {
		if (elapsedTime >= 480 || missionStatus === "FINISHED") {
			setIsLocked(true);
		} else {
			setIsLocked(false);
		}
	}, [elapsedTime, missionStatus]);

	const handleChange = (qId, value, subKey = null) => {
		if (isLocked) return;
		setAnswers((prev) => {
			if (subKey) {
				return {
					...prev,
					[qId]: {
						...(prev[qId] || {}),
						[subKey]: value,
					},
				};
			}
			return { ...prev, [qId]: value };
		});
	};

	const handleSubmit = async () => {
		if (isLocked || isSubmitting) return;
		setIsSubmitting(true);

		try {
			if (!user || !session?.currentCaseId) return;

			const submissionData = {
				answers,
				submittedAt: Date.now(),
				teamId: user.id,
				teamName: user.teamName,
				isGraded: false,
				totalScore: 0,
				bonusApplied: isBonusActive || false,
			};

			await update(
				ref(db, `submissions/${session.currentCaseId}/${user.id}`),
				submissionData
			);
		} catch (error) {
			console.error("Submission failed", error);
			alert("Transmission failed. Please try again.");
		} finally {
			setIsSubmitting(false);
		}
	};

	if (!questionsList.length) {
		return (
			<div className="flex flex-col items-center justify-center p-12 text-center border border-dashed border-sipcha-700/50 rounded-2xl bg-black/20">
				<Activity className="animate-pulse text-sipcha-500 mb-4" size={32} />
				<h3 className="text-sipcha-300 font-bold uppercase tracking-widest text-sm">
					Awaiting Mission Protocols...
				</h3>
			</div>
		);
	}

	// Normalize options: works for arrays OR objects
	const normalizeOptions = (options) => {
		if (!options) return [];

		// Your DB uses arrays like ["A", "B", "C", ...]
		if (Array.isArray(options)) {
			return options.map((opt) => ({
				id: opt,
				label: opt,
			}));
		}

		// Fallback if you ever use object form
		return Object.entries(options).map(([key, value]) => ({
			id: key,
			label: value,
		}));
	};

	return (
		<div className="relative pb-12">
			{/* LOCKED OVERLAY */}
			{isLocked && (
				<div className="absolute inset-0 z-50 bg-black/60 backdrop-blur-[2px] flex flex-col items-center justify-center rounded-2xl border border-sipcha-800">
					<div className="bg-black/90 p-8 rounded-2xl border border-red-900/50 shadow-2xl flex flex-col items-center animate-in zoom-in-95 duration-300">
						<Lock size={48} className="text-red-500 mb-4" />
						<h2 className="text-2xl font-black text-white uppercase tracking-widest mb-2">
							Protocol Locked
						</h2>
						<p className="text-red-400 font-mono text-sm">
							Transmission window closed. Data entry disabled.
						</p>
					</div>
				</div>
			)}

			<div className="space-y-8">
				{questionsList.map((q, index) => {
					const isMultiPart = q.type === "multi-part" || !!q.subQuestions;
					const isMCQ = q.type === "mcq";
					const isShort = q.type === "short";

					return (
						<div
							key={q.id}
							className={`group relative overflow-hidden rounded-2xl transition-all duration-300 ${
								focusedField === q.id
									? "bg-sipcha-900/60 border-gold/30 shadow-[0_0_30px_rgba(255,215,0,0.05)]"
									: "bg-sipcha-900/40 border-sipcha-700/30 hover:border-sipcha-600/50"
							} border backdrop-blur-md`}>
							{/* DECORATIVE BAR */}
							<div
								className={`absolute top-0 left-0 w-1.5 h-full transition-colors duration-300 ${
									focusedField === q.id ? "bg-gold" : "bg-sipcha-700/30"
								}`}
							/>

							<div className="p-6 md:p-8 pl-8 md:pl-10">
								{/* HEADER */}
								<div className="flex flex-col md:flex-row md:items-start gap-4 mb-6">
									<div className="flex items-center justify-center w-12 h-12 rounded-lg bg-black/40 border border-sipcha-700 text-sipcha-400 font-mono text-xl font-bold shrink-0 shadow-inner group-hover:text-gold group-hover:border-gold/30 transition-colors">
										{(index + 1).toString().padStart(2, "0")}
									</div>
									<div className="flex-1">
										<h3 className="font-bold text-lg md:text-xl text-sipcha-100 leading-snug">
											{q.text}
										</h3>
										{isMultiPart && (
											<p className="text-xs text-sipcha-500 mt-2 uppercase tracking-wider font-bold">
												Complete all data fields below
											</p>
										)}
									</div>
								</div>

								{/* INPUT AREA */}
								<div
									onFocus={() => setFocusedField(q.id)}
									onBlur={() => setFocusedField(null)}
									className="relative z-10">
									{isMultiPart ? (
										// --- MULTI-PART (uses subQuestions from your JSON) ---
										<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
											{q.subQuestions &&
												Object.entries(q.subQuestions).map(
													([subKey, subDef]) => (
														<div key={subKey} className="space-y-1.5">
															<label className="text-[10px] uppercase text-sipcha-400 font-bold tracking-widest pl-1">
																{subDef.label}
															</label>
															<input
																type="text"
																disabled={isLocked}
																value={answers[q.id]?.[subKey] || ""}
																onChange={(e) =>
																	handleChange(q.id, e.target.value, subKey)
																}
																className="w-full bg-black/40 border border-sipcha-700/50 text-sipcha-100 p-3 rounded-lg outline-none focus:border-gold focus:bg-sipcha-900/80 focus:ring-1 focus:ring-gold/50 transition-all font-mono text-sm placeholder-sipcha-800/50"
																placeholder="INPUT_DATA..."
															/>
														</div>
													)
												)}
										</div>
									) : isMCQ ? (
										// --- MCQ (type: "mcq", options: [...] ) ---
										<div className="grid grid-cols-1 gap-3">
											{normalizeOptions(q.options).map((opt) => {
												// store the LABEL as the answer (matches alternatives.text)
												const isSelected = answers[q.id] === opt.label;
												return (
													<button
														key={opt.id}
														onClick={() => handleChange(q.id, opt.label)}
														disabled={isLocked}
														className={`group/btn relative w-full text-left p-4 rounded-xl border transition-all duration-200 flex items-center justify-between ${
															isSelected
																? "bg-gold/10 border-gold text-white shadow-[0_0_15px_rgba(255,215,0,0.15)]"
																: "bg-black/20 border-sipcha-700/50 text-sipcha-300 hover:bg-sipcha-800/40 hover:border-sipcha-500 hover:text-white"
														}`}>
														<div className="flex items-center gap-4">
															<div
																className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all ${
																	isSelected
																		? "border-gold bg-gold"
																		: "border-sipcha-600 group-hover/btn:border-sipcha-400"
																}`}>
																{isSelected && (
																	<div className="w-2 h-2 rounded-full bg-black animate-pulse" />
																)}
															</div>
															<span className="font-medium">{opt.label}</span>
														</div>
														{isSelected && (
															<CheckCircle size={18} className="text-gold" />
														)}
													</button>
												);
											})}
										</div>
									) : (
										// --- SHORT / FREE TEXT (type: "short") ---
										<div className="relative group/input">
											<textarea
												value={answers[q.id] || ""}
												onChange={(e) => handleChange(q.id, e.target.value)}
												disabled={isLocked}
												rows={4}
												className="w-full bg-black/40 border border-sipcha-700/50 text-sipcha-100 p-4 rounded-xl outline-none focus:border-gold focus:bg-sipcha-900/80 focus:ring-1 focus:ring-gold/50 transition-all resize-none font-mono text-sm leading-relaxed placeholder-sipcha-800/50"
												placeholder="// Enter clinical findings and analysis here..."
											/>
											<div className="absolute bottom-3 right-3 pointer-events-none opacity-0 group-focus-within/input:opacity-100 transition-opacity">
												<span className="text-[10px] text-gold font-bold uppercase tracking-widest bg-black/60 px-2 py-1 rounded">
													Typing...
												</span>
											</div>
										</div>
									)}
								</div>
							</div>
						</div>
					);
				})}
			</div>

			{/* --- SUBMIT BUTTON AREA --- */}
			<div className="mt-8 pt-8 border-t border-white/10">
				<button
					onClick={handleSubmit}
					disabled={isLocked || isSubmitting}
					className={`
                        relative w-full group overflow-hidden rounded-xl font-black py-5 px-6
                        uppercase tracking-[0.2em] transition-all duration-300 transform
                        shadow-2xl border flex items-center justify-center gap-3
                       
                        ${
													isLocked
														? "bg-gray-900 border-gray-800 text-gray-500 cursor-not-allowed grayscale"
														: ""
												}

                        ${
													!isLocked && isBonusActive
														? "bg-gradient-to-br from-purple-600 via-indigo-600 to-violet-800 border-purple-400/50 text-white shadow-[0_0_40px_rgba(124,58,237,0.4)] ring-1 ring-white/20 ring-inset"
														: ""
												}

                        ${
													!isLocked && !isBonusActive
														? "bg-gradient-to-br from-[#FFD700] via-[#F59E0B] to-[#D97706] border-[#FCD34D]/50 text-black shadow-[0_0_40px_rgba(245,158,11,0.4)] ring-1 ring-white/30 ring-inset"
														: ""
												}

                        ${
													!isLocked && !isSubmitting
														? "hover:scale-[1.02] hover:-translate-y-1 active:scale-95 active:translate-y-0"
														: ""
												}
                    `}>
					{!isLocked && (
						<div className="absolute inset-0 -translate-x-full group-hover:animate-[shimmer_1.5s_infinite] bg-gradient-to-r from-transparent via-white/25 to-transparent skew-x-12 z-10" />
					)}

					<div className="relative z-20 flex items-center gap-3">
						{isSubmitting ? (
							<>
								<Loader2 className="animate-spin" size={24} />
								<span className="animate-pulse">Transmitting...</span>
							</>
						) : isLocked ? (
							<>
								<Lock size={20} /> Protocol Locked
							</>
						) : isBonusActive ? (
							<>
								<Zap
									size={24}
									className="fill-white animate-[bounce_2s_infinite]"
								/>
								<span className="drop-shadow-md">Submit with Bonus</span>
								<ChevronRight
									className="opacity-0 -ml-2 group-hover:opacity-100 group-hover:translate-x-2 transition-all duration-300"
									size={20}
								/>
							</>
						) : (
							<>
								<Send
									size={22}
									className="group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform duration-300"
								/>
								<span className="drop-shadow-sm">Transmit Data</span>
							</>
						)}
					</div>
				</button>

				{!isLocked && (
					<div
						className={`text-center mt-3 text-[10px] uppercase tracking-widest font-bold transition-colors ${
							isBonusActive ? "text-purple-400" : "text-sipcha-500"
						}`}>
						{isBonusActive
							? "✦ Double Points Protocol Engaged ✦"
							: "Standard Encryption Protocol"}
					</div>
				)}
			</div>
		</div>
	);
}
