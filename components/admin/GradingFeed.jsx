// @/components/admin/GradingFeed.jsx

"use client";

import React, { useState, useEffect } from "react";
import { Send, CheckCircle, AlertTriangle, Calculator } from "lucide-react";
import { db } from "@/lib/firebase";
import { ref, update, increment, get } from "firebase/database";
import GradingQuestion from "./GradingQuestion";

const normalizeText = (text) => {
	if (text === undefined || text === null) return "";
	return text.toString().trim().toLowerCase().replace(/\s+/g, " ");
};

// Compute autoLog for a single question
const computeAutoLogForQuestion = (qConfig, answer) => {
	if (!qConfig) return null;

	const isMultiPart = qConfig.type === "multi-part" || !!qConfig.subQuestions;

	// --- MULTI-PART ---
	if (isMultiPart) {
		const subLogs = {};
		let totalPoints = 0;

		const subQuestions = qConfig.subQuestions || {};
		Object.entries(subQuestions).forEach(([subKey, subCfg]) => {
			const userAns = answer?.[subKey];
			if (!userAns) {
				subLogs[subKey] = {
					matched: false,
					points: 0,
					expected: null,
					answerNormalized: "",
				};
				return;
			}

			const normAns = normalizeText(userAns);
			let bestPoints = 0;
			let bestAltText = null;

			(subCfg.alternatives || []).forEach((alt) => {
				if (!alt?.text) return;
				const normAlt = normalizeText(alt.text);
				if (normAns === normAlt && (alt.points || 0) > bestPoints) {
					bestPoints = alt.points || 0;
					bestAltText = alt.text;
				}
			});

			subLogs[subKey] = {
				matched: bestPoints > 0,
				points: bestPoints,
				expected: bestAltText,
				answerNormalized: normAns,
			};

			totalPoints += bestPoints;
		});

		return { isMultiPart: true, points: totalPoints, subLogs };
	}

	// --- SINGLE QUESTION (MCQ or SHORT) ---
	const userAns = answer;
	if (userAns === undefined || userAns === null || userAns === "") {
		return {
			matched: false,
			points: 0,
			expected: null,
			answerNormalized: "",
		};
	}

	const normAns = normalizeText(userAns);
	let bestPoints = 0;
	let bestAltText = null;

	(qConfig.alternatives || []).forEach((alt) => {
		if (!alt?.text) return;
		const normAlt = normalizeText(alt.text);
		if (normAns === normAlt && (alt.points || 0) > bestPoints) {
			bestPoints = alt.points || 0;
			bestAltText = alt.text;
		}
	});

	return {
		matched: bestPoints > 0,
		points: bestPoints,
		expected: bestAltText,
		answerNormalized: normAns,
	};
};

// Compute autoLogs for an entire submission (IMPORTANT: iterate ALL questions)
const computeAutoLogsForSubmission = (submission, questionConfig) => {
	const logs = {};
	const answers = submission.answers || {};

	Object.entries(questionConfig || {}).forEach(([qId, qCfg]) => {
		logs[qId] = computeAutoLogForQuestion(qCfg, answers[qId]);
	});

	return logs;
};

const GradingFeed = ({ submissions, currentCaseId }) => {
	const [expandedId, setExpandedId] = useState(null);
	const [detailedScores, setDetailedScores] = useState({});
	const [questionConfig, setQuestionConfig] = useState({});
	const [autoLogs, setAutoLogs] = useState({}); // auto-graded logs by submission

	// Load question config for the current case
	useEffect(() => {
		if (!currentCaseId) return;

		const keyRef = ref(db, `cases/${currentCaseId}/questions`);
		get(keyRef).then((snap) => {
			if (snap.exists()) setQuestionConfig(snap.val());
			else setQuestionConfig({});
		});
	}, [currentCaseId]);

	// Build autoLogs whenever questions or submissions change
	useEffect(() => {
		if (!currentCaseId || !submissions.length) return;
		if (!questionConfig || Object.keys(questionConfig).length === 0) return;

		const allLogs = {};
		submissions.forEach((sub) => {
			allLogs[sub.id] = computeAutoLogsForSubmission(sub, questionConfig);
		});
		setAutoLogs(allLogs);
	}, [submissions, questionConfig, currentCaseId]);

	const toggleExpand = (sub) => {
		if (expandedId === sub.id) {
			setExpandedId(null);
			return;
		}

		setExpandedId(sub.id);

		// Initialize scores when expanding for the first time
		if (!detailedScores[sub.id]) {
			let initial = {};

			// If already graded, use stored breakdown
			if (sub.isGraded && sub.scoreBreakdown) {
				initial = sub.scoreBreakdown;
			}
			// Otherwise, initialize from autoLogs
			else if (autoLogs[sub.id]) {
				Object.entries(autoLogs[sub.id]).forEach(([qId, log]) => {
					if (!log) return;

					// Multi-part
					if (log.subLogs) {
						const subScores = {};
						Object.entries(log.subLogs).forEach(([sKey, sLog]) => {
							if (sLog?.points) subScores[sKey] = sLog.points;
						});
						if (Object.keys(subScores).length) initial[qId] = subScores;
					} else if (log.points) {
						initial[qId] = log.points;
					}
				});
			}

			setDetailedScores((prev) => ({ ...prev, [sub.id]: initial }));
		}
	};

	const handleScoreChange = (subId, qId, value) => {
		setDetailedScores((prev) => ({
			...prev,
			[subId]: {
				...(prev[subId] || {}),
				[qId]: value, // can be number OR object (for multi-part)
			},
		}));
	};

	const calculateTotal = (subId) => {
		const scores = detailedScores[subId] || {};
		return Object.values(scores).reduce((acc, curr) => {
			if (typeof curr === "object" && curr !== null) {
				const subTotal = Object.values(curr).reduce(
					(sAcc, sVal) => sAcc + (Number(sVal) || 0),
					0
				);
				return acc + subTotal;
			}
			return acc + (Number(curr) || 0);
		}, 0);
	};

	const handleSubmitScore = async (submission) => {
		if (!currentCaseId) return;
		const totalScore = calculateTotal(submission.id);

		try {
			await update(ref(db, `submissions/${currentCaseId}/${submission.id}`), {
				totalScore,
				isGraded: true,
				gradedAt: Date.now(),
				scoreBreakdown: detailedScores[submission.id] || {},
			});

			await update(ref(db, `teams/${submission.teamId}`), {
				score: increment(totalScore),
			});

			setExpandedId(null);
		} catch (error) {
			console.error(error);
			alert("Error saving grade.");
		}
	};

	if (!submissions.length) return null;

	const questionIds = Object.keys(questionConfig || {});

	return (
		<div className="space-y-4">
			{submissions.map((sub) => {
				const isExpanded = expandedId === sub.id;

				return (
					<div
						key={sub.id}
						className={`transition-all duration-300 rounded-xl overflow-hidden border ${
							isExpanded
								? "bg-sipcha-800/40 border-sipcha-600"
								: "bg-sipcha-900/60 border-sipcha-600/30 hover:bg-white/5"
						}`}>
						<div
							onClick={() => toggleExpand(sub)}
							className="p-6 cursor-pointer flex items-center justify-between transition-colors">
							<div className="flex items-center gap-6">
								<div
									className={`w-4 h-4 rounded-full shadow-lg ${
										sub.isGraded
											? "bg-green-500 shadow-[0_0_10px_#22c55e]"
											: "bg-red-500 animate-pulse shadow-[0_0_10px_#ef4444]"
									}`}
								/>
								<div>
									<h3 className="font-bold text-white text-lg group-hover:text-gold transition-colors">
										{sub.teamName}
									</h3>
									<p className="text-xs text-sipcha-400 font-mono">
										ID: {sub.id?.slice?.(-4) || sub.id}
									</p>
								</div>
							</div>

							<div className="flex items-center gap-6">
								{sub.isGraded ? (
									<span className="text-xl font-mono font-bold text-green-400">
										{sub.totalScore} pts
									</span>
								) : (
									<div className="flex items-center gap-2 text-yellow-500 animate-pulse">
										<AlertTriangle size={18} />
										<span className="text-xs font-bold uppercase tracking-widest hidden md:inline">
											Review Needed
										</span>
									</div>
								)}
								<span
									className={`text-sipcha-500 transition-transform duration-300 ${
										isExpanded ? "rotate-180" : ""
									}`}>
									▼
								</span>
							</div>
						</div>

						{isExpanded && (
							<div className="p-8 border-t border-sipcha-700 bg-black/20 animate-fade-in">
								<h4 className="text-xs text-gold uppercase font-bold mb-6 tracking-widest flex items-center gap-2">
									<CheckCircle size={14} /> Diagnostic Analysis
								</h4>

								<div className="mb-8">
									{questionIds.map((qId, idx) => (
										<GradingQuestion
											key={qId}
											index={idx}
											questionText={questionConfig[qId]?.text}
											config={questionConfig[qId]}
											answer={sub.answers?.[qId]} // may be undefined
											autoLog={autoLogs[sub.id]?.[qId]}
											score={detailedScores[sub.id]?.[qId]}
											isGraded={sub.isGraded}
											onScoreChange={(val) =>
												handleScoreChange(sub.id, qId, val)
											}
										/>
									))}
								</div>

								{!sub.isGraded && (
									<div className="mt-8 bg-sipcha-800/30 rounded-xl p-6 border border-sipcha-600/30 flex flex-col md:flex-row justify-between items-center gap-6">
										<div className="flex items-center gap-4">
											<div className="p-3 bg-sipcha-700/50 rounded-lg">
												<Calculator className="text-sipcha-300" size={24} />
											</div>
											<div>
												<div className="text-[10px] text-sipcha-400 uppercase font-bold tracking-widest">
													Calculated Total
												</div>
												<div className="text-3xl font-mono font-black text-white">
													{calculateTotal(sub.id)}{" "}
													<span className="text-base text-gold font-sans font-bold">
														pts
													</span>
												</div>
											</div>
										</div>
										<button
											onClick={() => handleSubmitScore(sub)}
											className="bg-gold text-sipcha-900 hover:bg-white hover:text-black font-black py-4 px-10 rounded-lg shadow-glow transition-all uppercase tracking-[0.2em] flex items-center justify-center gap-3">
											<Send size={18} /> Confirm Grade
										</button>
									</div>
								)}
							</div>
						)}
					</div>
				);
			})}
		</div>
	);
};

export default GradingFeed;
