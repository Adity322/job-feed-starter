import jobs from "@/data/fresher-feed.json";
import JobFeed, { type Job } from "@/components/JobFeed";

export default function Page() {
  return <JobFeed jobs={jobs as Job[]} />;
}
