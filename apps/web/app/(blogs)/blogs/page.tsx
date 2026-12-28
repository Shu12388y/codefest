import { BlogList } from "./BlogList";
import { getBlogs } from "@/lib/blogs";
import { getServerAuthToken } from "@/lib/serverAuth";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function BlogPage() {
  const token = await getServerAuthToken();
  if (!token) redirect("/sign-in");
  const blogs = await getBlogs(token);

  return <BlogList blogs={blogs} />;
}
