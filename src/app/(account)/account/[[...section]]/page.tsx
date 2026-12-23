import Dashboard from "@/features/account/Dashboard";
export default async function Customer({
  params,
}: {
  params: Promise<{ section?: string[] }>;
}) {
  const { section = [] } = await params;
  return <Dashboard path={section} key={section.join("/")} />;
}
