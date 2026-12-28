import { PyqTestRunner } from "./PyqTestRunner";
import { getServerAuthToken } from "@/lib/serverAuth";
import { redirect } from "next/navigation";

export default async function PyqTestPage() {
  const token = await getServerAuthToken();
  if (!token) redirect("/sign-in");
  return <PyqTestRunner />;
}
