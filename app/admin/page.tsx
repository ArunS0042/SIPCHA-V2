"use client";
import { QuizProvider } from "@/context/QuizContext";
import AdminPanel from "@/components/admin/AdminPanel";
import TeamManager from "@/components/admin/TeamManager";

export default function AdminPage() {
	return (
		<QuizProvider>
			<div className="min-h-screen bg-bronze-gradient text-white font-sans selection:bg-gold selection:text-sipcha-900 p-6 md:p-12">
				<div>
					<AdminPanel />
					<TeamManager />
				</div>
			</div>
		</QuizProvider>
	);
}
