import { PyqTestCatalog } from "./PyqTestCatalog";
import { getServerAuthToken } from "@/lib/serverAuth";
import { redirect } from "next/navigation";

export default async function PyqPage() {
  const token = await getServerAuthToken();
  if (!token) redirect("/sign-in");
  return <PyqTestCatalog />;
}
