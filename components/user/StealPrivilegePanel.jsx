"use client";

import React, { useEffect, useState } from "react";
import { Sparkles, ShieldCheck, AlertCircle } from "lucide-react";
import { db } from "@/lib/firebase";
import { ref, get, update } from "firebase/database";
import { useQuiz } from "@/context/QuizContext";

/**
 * StealPrivilegePanel
 *
 * Rules implemented:
 * - If this team is allowed to use the Perfect Score privilege (canSteal === true):
 *   - If there are other teams that currently hold a special privilege, this team
 *     can steal it from one selected team.
 *   - If no team holds a special privilege, this team may directly receive it.
 *
 * Assumptions:
 * - Each team lives under `teams/{teamId}`.
 * - Each team has a boolean field `has_special_privilege` in the DB.
 *
 * You can adjust the field names to match your schema.
 */

const StealPrivilegePanel = ({ canSteal }) => {
	const { user } = useQuiz();

	const [loading, setLoading] = useState(false);
	const [eligibleTeams, setEligibleTeams] = useState([]);
	const [selectedTeamId, setSelectedTeamId] = useState(null);
	const [status, setStatus] = useState({ type: null, message: "" });

	// Load teams that currently hold the special privilege (except the current team)
	useEffect(() => {
		const fetchTeams = async () => {
			if (!user || !canSteal) return;

			try {
				const teamsRef = ref(db, "teams");
				const snapshot = await get(teamsRef);

				if (!snapshot.exists()) {
					setEligibleTeams([]);
					return;
				}

				const raw = snapshot.val();

				const list = Object.entries(raw)
					.map(([id, data]) => ({
						id,
						name: data.teamName || data.real_name || "Unknown Team",
						hasSpecial: !!data.has_special_privilege,
					}))
					.filter((team) => team.id !== user.id && team.hasSpecial);

				setEligibleTeams(list);
			} catch (error) {
				console.error("Failed to fetch teams for stealing:", error);
				setStatus({
					type: "error",
					message: "Unable to load teams with special privileges.",
				});
			}
		};

		fetchTeams();
	}, [user, canSteal]);

	const grantPrivilegeToSelf = async () => {
		if (!user?.id) return;

		await update(ref(db, `teams/${user.id}`), {
			has_special_privilege: true,
		});
	};

	const handleSteal = async () => {
		if (!user?.id || !canSteal) return;

		setLoading(true);
		setStatus({ type: null, message: "" });

		try {
			// 1) No team has the privilege -> grant directly to this team
			if (eligibleTeams.length === 0) {
				await grantPrivilegeToSelf();
				setStatus({
					type: "success",
					message:
						"No other team currently holds a special privilege. Your team has now been granted the privilege.",
				});
				return;
			}

			// 2) Must pick a target team
			if (!selectedTeamId) {
				setStatus({
					type: "error",
					message: "Please select a team to steal the special privilege from.",
				});
				return;
			}

			// 3) Remove privilege from the selected team and give it to the current team
			const updates = [
				update(ref(db, `teams/${selectedTeamId}`), {
					has_special_privilege: false,
				}),
				update(ref(db, `teams/${user.id}`), {
					has_special_privilege: true,
				}),
			];

			await Promise.all(updates);

			const stolenTeam = eligibleTeams.find((t) => t.id === selectedTeamId);

			setStatus({
				type: "success",
				message: `You successfully stole the special privilege from "${
					stolenTeam?.name || "Unknown Team"
				}".`,
			});

			// Update local state to reflect the removal of the privilege from that team
			setEligibleTeams((prev) =>
				prev.filter((team) => team.id !== selectedTeamId)
			);
		} catch (error) {
			console.error("Steal privilege failed:", error);
			setStatus({
				type: "error",
				message:
					"Something went wrong while applying the steal. Please try again.",
			});
		} finally {
			setLoading(false);
		}
	};

	// If this team is not allowed to steal, show nothing
	if (!canSteal) return null;

	if (!user) {
		return (
			<div className="mt-8 max-w-md w-full mx-auto bg-black/40 border border-sipcha-800 rounded-xl p-6 text-sipcha-400 text-sm">
				You need to be logged in to use the Perfect Score privilege.
			</div>
		);
	}

	const noTargets = eligibleTeams.length === 0;

	return (
		<div className="mt-10 w-full max-w-xl mx-auto bg-black/40 border border-sipcha-700 rounded-2xl p-6 backdrop-blur-md">
			<div className="flex items-center gap-3 mb-4">
				<div className="p-2 rounded-full bg-green-500/15 border border-green-500/60 shadow-[0_0_20px_rgba(34,197,94,0.5)]">
					<Sparkles className="w-5 h-5" />
				</div>
				<div className="text-left">
					<p className="text-xs uppercase tracking-[0.25em] text-sipcha-500 font-semibold">
						Special Privilege Protocol
					</p>
					<h2 className="text-lg font-bold text-white">
						Use your Perfect Score to steal a privilege
					</h2>
				</div>
			</div>

			{noTargets ? (
				<div className="text-sm text-sipcha-300 mb-4">
					Currently, no other team holds a special privilege.
					<br />
					When you confirm, the system will{" "}
					<span className="font-semibold text-green-400">
						grant the special privilege directly to your team
					</span>{" "}
					according to the rules.
				</div>
			) : (
				<>
					<p className="text-sm text-sipcha-300 mb-4">
						Your team achieved a Perfect Score! Select one team below to{" "}
						<span className="font-semibold text-green-400">
							steal the special privilege
						</span>{" "}
						from:
					</p>

					<div className="space-y-2 mb-4">
						{eligibleTeams.map((team) => (
							<button
								key={team.id}
								type="button"
								onClick={() => setSelectedTeamId(team.id)}
								className={`w-full flex items-center justify-between rounded-lg border px-4 py-3 text-sm transition
                  ${
										selectedTeamId === team.id
											? "border-green-400 bg-green-500/10 text-white"
											: "border-sipcha-800 bg-black/30 text-sipcha-300 hover:border-sipcha-600 hover:bg-black/50"
									}`}>
								<span className="flex items-center gap-2">
									<ShieldCheck className="w-4 h-4" />
									<span className="font-medium">{team.name}</span>
								</span>

								<span className="text-[11px] uppercase tracking-[0.2em] text-sipcha-500">
									Holds Privilege
								</span>
							</button>
						))}
					</div>
				</>
			)}

			{status.message && (
				<div
					className={`mt-2 mb-4 flex items-start gap-2 text-xs rounded-lg px-3 py-2 border
            ${
							status.type === "success"
								? "border-green-500/70 bg-green-500/10 text-green-200"
								: "border-red-500/70 bg-red-500/10 text-red-100"
						}`}>
					<AlertCircle className="w-4 h-4 mt-[1px]" />
					<span>{status.message}</span>
				</div>
			)}

			<button
				type="button"
				onClick={handleSteal}
				disabled={loading}
				className="w-full mt-1 inline-flex items-center justify-center rounded-xl px-4 py-3 text-sm font-semibold uppercase tracking-[0.25em]
          bg-green-500 hover:bg-green-400 disabled:bg-sipcha-700 disabled:text-sipcha-400
          text-black transition shadow-[0_0_30px_rgba(34,197,94,0.6)]">
				{loading
					? "Processing..."
					: noTargets
					? "Claim Special Privilege"
					: "Steal Special Privilege"}
			</button>
		</div>
	);
};

export default StealPrivilegePanel;
