import { QuizProvider } from "@/context/QuizContext";
import BigScreenDisplay from "@/components/BigScreenDisplay";

export const metadata = {
	title: "SIPCHA - Live Stage",
	viewport: "width=device-width, initial-scale=1, maximum-scale=1",
};

export default function ProjectorPage() {
	return (
		<QuizProvider>
			<BigScreenDisplay />
		</QuizProvider>
	);
}
