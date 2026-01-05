"use client";
import { useEffect, useState } from "react";
import { useQuiz } from "@/context/QuizContext";
import { db } from "@/lib/firebase";
import { ref, onValue } from "firebase/database";

export default function AdminSubmissionView() {
	const { session } = useQuiz();
	const [submissions, setSubmissions] = useState([]);
	const [expandedTeamId, setExpandedTeamId] = useState(null);

	// Listen to submissions for the ACTIVE case
	useEffect(() => {
		if (!session.currentCaseId) return;

		const subRef = ref(db, `submissions/${session.currentCaseId}`);
		const unsub = onValue(subRef, (snapshot) => {
			const data = snapshot.val();
			if (data) {
				// Convert object to array and sort by submission time (earliest first)
				const subArray = Object.entries(data)
					.map(([id, val]) => ({
						id,
						...val,
					}))
					.sort((a, b) => a.submittedAt - b.submittedAt);

				setSubmissions(subArray);
			} else {
				setSubmissions([]);
			}
		});

		return () => unsub();
	}, [session.currentCaseId]);

	// Helper for timestamps
	const formatTime = (ts) => new Date(ts).toLocaleTimeString();

	if (!session.currentCaseId) return null;

	return (
		<div className="bg-white rounded-lg shadow-lg overflow-hidden border border-slate-200 mt-8 text-slate-800">
			<div className="bg-slate-100 px-6 py-4 border-b border-slate-200 flex justify-between items-center">
				<div>
					<h2 className="text-xl font-bold text-slate-800">
						Incoming Submissions
					</h2>
					<p className="text-sm text-slate-500">
						Case ID: {session.currentCaseId}
					</p>
				</div>
				<div className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm font-bold">
					Total: {submissions.length}
				</div>
			</div>

			{submissions.length === 0 ? (
				<div className="p-8 text-center text-slate-400 italic">
					No submissions yet. Waiting for teams...
				</div>
			) : (
				<div className="overflow-x-auto">
					<table className="w-full text-left">
						<thead>
							<tr className="bg-slate-50 text-slate-600 text-sm uppercase tracking-wider">
								<th className="px-6 py-3 font-bold">Time</th>
								<th className="px-6 py-3 font-bold">Team Name</th>
								<th className="px-6 py-3 font-bold">Member</th>
								<th className="px-6 py-3 font-bold text-center">Actions</th>
							</tr>
						</thead>
						<tbody className="divide-y divide-slate-100">
							{submissions.map((sub) => (
								<>
									<tr
										key={sub.id}
										className={`hover:bg-blue-50 transition-colors ${
											expandedTeamId === sub.id ? "bg-blue-50" : ""
										}`}>
										<td className="px-6 py-4 font-mono text-sm text-slate-500">
											{formatTime(sub.submittedAt)}
										</td>
										<td className="px-6 py-4 font-bold text-slate-800">
											{sub.teamName}
										</td>
										<td className="px-6 py-4 text-slate-600">
											{sub.memberName}
										</td>
										<td className="px-6 py-4 text-center">
											<button
												onClick={() =>
													setExpandedTeamId(
														expandedTeamId === sub.id ? null : sub.id
													)
												}
												className="text-blue-600 hover:text-blue-800 font-bold text-sm underline">
												{expandedTeamId === sub.id
													? "Hide Answers"
													: "View Answers"}
											</button>
										</td>
									</tr>

									{/* EXPANDED ANSWER VIEW */}
									{expandedTeamId === sub.id && (
										<tr className="bg-slate-50">
											<td colSpan="4" className="px-6 py-4">
												<div className="grid gap-4 md:grid-cols-2">
													{Object.entries(sub.answers || {}).map(
														([qId, answer]) => (
															<div
																key={qId}
																className="bg-white p-3 rounded border border-slate-200 shadow-sm">
																<div className="text-xs font-bold text-slate-400 uppercase mb-1">
																	Question ID: {qId}
																</div>
																<div className="text-slate-800 font-medium">
																	{answer}
																</div>
															</div>
														)
													)}
												</div>
											</td>
										</tr>
									)}
								</>
							))}
						</tbody>
					</table>
				</div>
			)}
		</div>
	);
}
