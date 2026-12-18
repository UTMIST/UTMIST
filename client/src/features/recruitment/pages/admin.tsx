import AdminPageClient from "@/features/recruitment/components/AdminPageClient";
import AddCalendly from "@/features/recruitment/components/AddCalendly";
import { requireAdmin } from "@/shared/lib/server";

export default async function AdminPage() {
  const userRow = await requireAdmin("analytics");

  // pass user data to client if needed (has to be plain data)
  return (
    <>
      <AddCalendly userId={userRow.id} calendly={userRow.calendly ?? ""} />
      <AdminPageClient />
    </>
  );
}
