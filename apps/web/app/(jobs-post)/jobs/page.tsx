import { JobList } from "./JobList";
import { getJobs } from "@/lib/jobs";
import { getServerAuthToken } from "@/lib/serverAuth";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function JobsPage() {
	const token = await getServerAuthToken();
	if (!token) redirect("/sign-in");
	const jobs = await getJobs(token);
	return <JobList jobs={jobs} />;
}
