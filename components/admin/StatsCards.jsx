import React from "react";
import { Users, Clock, CheckCircle } from "lucide-react";

const StatsCards = ({ submissions }) => {
	const total = submissions.length;
	const graded = submissions.filter((s) => s.isGraded).length;
	const pending = total - graded;

	return (
		<div className="grid grid-cols-1 md:grid-cols-3 gap-6">
			<Card
				icon={<Users className="text-blue-400" />}
				label="Total Submissions"
				value={total}
				color="blue"
			/>
			<Card
				icon={<CheckCircle className="text-green-400" />}
				label="Evaluated"
				value={graded}
				color="green"
			/>
			<Card
				icon={<Clock className="text-yellow-400" />}
				label="Pending Review"
				value={pending}
				color="yellow"
				highlight={pending > 0}
			/>
		</div>
	);
};

const Card = ({ icon, label, value, color, highlight }) => (
	<div
		className={`bg-sipcha-900/60 backdrop-blur-md border rounded-xl p-6 shadow-glass flex items-center gap-4 transition-all ${
			highlight
				? "border-yellow-500/50 shadow-[0_0_15px_rgba(234,179,8,0.1)]"
				: "border-sipcha-500/30"
		}`}>
		<div
			className={`p-3 rounded-lg border bg-${color}-500/10 border-${color}-500/20`}>
			{icon}
		</div>
		<div>
			<div
				className={`text-3xl font-black ${
					highlight ? "text-yellow-400" : "text-white"
				}`}>
				{value}
			</div>
			<div className="text-[10px] text-sipcha-400 uppercase tracking-widest font-bold">
				{label}
			</div>
		</div>
	</div>
);

export default StatsCards;
