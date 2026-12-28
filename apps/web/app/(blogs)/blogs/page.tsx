import { BlogList } from "./BlogList";
import { getBlogs } from "@/lib/blogs";

export const revalidate = 3600;

export default async function BlogPage() {
  const blogs = await getBlogs();

  return <BlogList blogs={blogs} />;
}
