"use client";

import React, { useMemo, useState } from "react";
import { db } from "@/lib/firebase";
import { ref, push, set, update, get, increment } from "firebase/database";
import { AlertTriangle, Send, CheckCircle } from "lucide-react";
import { useQuiz } from "@/context/QuizContext";

export default function ChallengeButton() {
	const { user, session } = useQuiz();

	const caseId = useMemo(
		() => session?.currentCaseId || session?.config?.current_case_id || null,
		[session]
	);

	const [sending, setSending] = useState(false);
	const [sent, setSent] = useState(false);

	const submitChallenge = async () => {
		if (!caseId || !user?.id) return;
		if (sending) return;

		setSending(true);
		try {
			// 1) Create a challenge record (multiple allowed)
			const payload = {
				createdAt: Date.now(),
				caseId,
				teamId: user.id,
				teamName: user.teamName,
				status: "PENDING",
			};

			const newRef = push(ref(db, `challenges/${caseId}/${user.id}`));
			await set(newRef, payload);

			// 2) Update team flags so admin can see "Challenged"
			const teamRef = ref(db, `teams/${user.id}`);

			await update(teamRef, {
				is_challenged: true,
				challenge_count: increment(1),
			});

			setSent(true);
			setTimeout(() => setSent(false), 2200);
		} catch (e) {
			console.error("Challenge submit failed:", e);
			alert("Failed to submit challenge. Please try again.");
		} finally {
			setSending(false);
		}
	};

	return (
		<div className="w-full max-w-md mt-6">
			<div className="bg-black/40 border border-sipcha-700 rounded-xl p-5 backdrop-blur-md">
				<div className="flex items-start gap-2">
					<div className="flex-1">
						<div className="text-white font-black uppercase tracking-widest text-sm">
							Challenge
						</div>
						<p className="text-xs text-sipcha-400 font-mono mt-1">
							Submit a challenge to notify staff. You can submit multiple times.
						</p>

						<button
							onClick={submitChallenge}
							disabled={!user?.id || !caseId || sending}
							className={`mt-4 w-full rounded-xl py-3 font-black uppercase tracking-[0.2em] text-xs border transition flex items-center justify-center gap-2
                bg-yellow-400/90 text-black border-yellow-300 hover:bg-white
                ${sending ? "opacity-80 cursor-wait" : ""}`}>
							{sent ? (
								<>
									<CheckCircle size={16} /> Sent
								</>
							) : (
								<>
									<Send size={16} />{" "}
									{sending ? "Sending..." : "Submit Challenge"}
								</>
							)}
						</button>
					</div>
				</div>
			</div>
		</div>
	);
}
