// @/components/admin/GradingQuestion.jsx

"use client";

import React from "react";
import { CheckCircle, Lock } from "lucide-react";

const styles = `
  .no-spinner::-webkit-inner-spin-button,
  .no-spinner::-webkit-outer-spin-button {
    -webkit-appearance: none;
    margin: 0;
  }
  .no-spinner {
    -moz-appearance: textfield;
  }
`;

const AlternativesList = ({
	title = "Accepted answers",
	alternatives = [],
	expected,
}) => {
	if (!Array.isArray(alternatives) || alternatives.length === 0) return null;

	const expectedNorm = expected?.toString().trim().toLowerCase() || null;

	return (
		<div className="mt-2 text-[11px] text-sipcha-400">
			<div className="uppercase tracking-widest font-bold text-[10px] text-sipcha-500 mb-1">
				{title}
			</div>
			<ul className="space-y-0.5">
				{alternatives.map((alt, idx) => {
					const altText = alt?.text ?? "";
					const isExpected =
						expectedNorm &&
						altText.toString().trim().toLowerCase() === expectedNorm;

					return (
						<li
							key={`${altText}-${idx}`}
							className={`flex items-center justify-between gap-2 rounded px-2 py-0.5 ${
								isExpected ? "bg-green-900/30 text-green-100" : ""
							}`}>
							<span className="font-mono">
								{altText || (
									<span className="italic text-sipcha-600">(no text)</span>
								)}
							</span>
							{typeof alt?.points === "number" && (
								<span className="text-[10px] font-bold text-sipcha-500">
									{alt.points} pts
								</span>
							)}
						</li>
					);
				})}
			</ul>
		</div>
	);
};

const OptionsList = ({ options }) => {
	if (!options) return null;

	const normalized = Array.isArray(options)
		? options.map((o) => ({ id: String(o), label: String(o) }))
		: Object.entries(options).map(([k, v]) => ({ id: k, label: String(v) }));

	if (!normalized.length) return null;

	return (
		<div className="mt-3 text-[11px] text-sipcha-400">
			<div className="uppercase tracking-widest font-bold text-[10px] text-sipcha-500 mb-1">
				MCQ options
			</div>
			<div className="flex flex-wrap gap-2">
				{normalized.map((opt) => (
					<span
						key={opt.id}
						className="px-2 py-1 rounded bg-black/30 border border-sipcha-700/60 font-mono text-sipcha-200">
						{opt.label}
					</span>
				))}
			</div>
		</div>
	);
};

const SubQuestionRow = ({
	label,
	answer,
	score,
	isGraded,
	autoLog,
	alternatives = [],
	onScoreChange,
}) => {
	const isAutoMatched = !!autoLog?.matched;

	return (
		<div className="mt-4 p-4 bg-black/30 rounded-xl border border-white/5 flex flex-col xl:flex-row gap-4">
			<div className="flex-1 space-y-2">
				<div className="flex justify-between items-center">
					<span className="text-xs text-sipcha-300 font-bold uppercase tracking-widest">
						{label}
					</span>
					{isAutoMatched && (
						<span className="text-[10px] text-green-400 font-mono flex items-center gap-1">
							<CheckCircle size={10} /> Auto-match ({autoLog.points} pts)
						</span>
					)}
				</div>

				<div
					className={`p-3 rounded border text-sm font-medium ${
						isAutoMatched
							? "bg-green-900/10 border-green-500/20 text-green-100"
							: "bg-black/40 border-sipcha-700 text-sipcha-100"
					}`}>
					{answer || (
						<span className="italic text-gray-600">No answer provided</span>
					)}
				</div>

				{/* Accepted alternatives from Firebase */}
				<AlternativesList
					alternatives={alternatives}
					expected={autoLog?.expected}
				/>
			</div>

			<div className="xl:w-64 flex-shrink-0">
				{isGraded ? (
					<div className="h-full flex items-center justify-end gap-2 text-green-500 bg-green-950/20 px-4 rounded border border-green-500/20">
						<Lock size={12} />
						<span className="text-xl font-mono font-bold">
							{score || 0} pts
						</span>
					</div>
				) : (
					<div className="space-y-2">
						<div className="relative">
							<input
								type="number"
								placeholder="0"
								className="no-spinner w-full bg-black border border-sipcha-600 text-gold text-right pr-8 pl-4 py-2 rounded focus:border-gold outline-none font-mono font-bold"
								value={score === undefined || score === "" ? "" : score}
								onChange={(e) => onScoreChange(e.target.value)}
							/>
							<span className="absolute right-3 top-2.5 text-xs text-sipcha-500 font-bold pointer-events-none">
								pts
							</span>
						</div>
						<div className="flex gap-1">
							{[10, 25, 50].map((points) => (
								<button
									key={points}
									onClick={() => onScoreChange(points)}
									className={`flex-1 py-1 text-[9px] font-bold rounded border transition-all ${
										Number(score) === points
											? "bg-green-600 text-white border-green-500"
											: "bg-sipcha-900 text-green-600 border-green-900/40 hover:bg-green-900/30"
									}`}>
									{points}
								</button>
							))}
						</div>
					</div>
				)}
			</div>
		</div>
	);
};

const GradingQuestion = ({
	index,
	questionText,
	config,
	answer,
	autoLog,
	score,
	isGraded,
	onScoreChange,
}) => {
	const isMultiPart = config?.type === "multi-part";
	const isMCQ = config?.type === "mcq";

	return (
		<div className="bg-sipcha-900/40 p-5 rounded-xl border border-sipcha-700/50 mb-6">
			<style>{styles}</style>

			<div className="text-[10px] text-sipcha-400 uppercase font-bold mb-2">
				Query {index + 1}
			</div>
			<div className="text-white font-medium mb-1">{questionText}</div>

			{/* Optional: show MCQ options so professor can see choices too */}
			{isMCQ && <OptionsList options={config?.options} />}

			{isMultiPart ? (
				<div className="space-y-2 border-l-2 border-sipcha-700 pl-2 md:pl-4 mt-3">
					{config?.subQuestions &&
						Object.entries(config.subQuestions).map(([subKey, subConfig]) => (
							<SubQuestionRow
								key={subKey}
								label={subConfig.label}
								answer={answer?.[subKey]}
								autoLog={autoLog?.subLogs?.[subKey]}
								score={score?.[subKey]}
								isGraded={isGraded}
								alternatives={subConfig.alternatives}
								onScoreChange={(val) => {
									const currentScores =
										typeof score === "object" && score !== null ? score : {};
									onScoreChange({ ...currentScores, [subKey]: Number(val) });
								}}
							/>
						))}
				</div>
			) : (
				<SubQuestionRow
					label="Answer"
					answer={answer}
					autoLog={autoLog}
					score={score}
					isGraded={isGraded}
					alternatives={config?.alternatives}
					onScoreChange={onScoreChange}
				/>
			)}
		</div>
	);
};

export default GradingQuestion;
