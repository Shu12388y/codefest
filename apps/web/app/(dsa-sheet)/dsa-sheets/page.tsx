import { DsaQuestionList } from "./DsaQuestionList";
import { getDsaQuestions } from "@/lib/dsaQuestions";
import { getServerAuthToken } from "@/lib/serverAuth";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function DsaSheetsPage() {
	const token = await getServerAuthToken();
	if (!token) redirect("/sign-in");
	const questions = await getDsaQuestions(token);
	return <DsaQuestionList questions={questions} />;
}
