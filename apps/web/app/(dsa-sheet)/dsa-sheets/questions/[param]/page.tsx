import { QuestionWorkspace } from "./QuestionWorkspace";
import { getServerAuthToken } from "@/lib/serverAuth";
import { redirect } from "next/navigation";

type QuestionPageProps = {
  params: Promise<{ param: string }>;
};

export default async function QuestionPage({ params }: QuestionPageProps) {
  const { param } = await params;
  const token = await getServerAuthToken();
  if (!token) redirect("/sign-in");

  return <QuestionWorkspace id={param} />;
}
