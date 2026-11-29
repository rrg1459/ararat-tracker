import { createClient } from "./utils/supabase";
import HomeClientShell from "./components/HomeClientShell";
import { getAttendanceDates } from "./attendance/attendance-dates";

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ view?: string; date?: string; local_today?: string }>;
}) {
  const supabase = await createClient();
  const { view, date, local_today } = await searchParams;

  const { data: { user } } = await supabase.auth.getUser();

  let profileData = null;
  if (user) {
    const { data: profile, error } = await supabase
      .from("profiles")
      .select("email, role, full_name")
      .eq("id", user.id)
      .single();

    if (!error) {
      profileData = profile;
    }
  }

  const userName = profileData?.full_name?.trim().split(/\s+/).slice(0, 2).join(" ") || "Usuario";
  const userRole = profileData?.role || "Anotador";

  // Validamos si tiene permisos de administración
  const isAdminOrSuperAdmin = userRole === "admin" || userRole === "superadmin";

  const currentView = view === "people" ? "people" : "attendance";
  const serverToday = local_today && /^\d{4}-\d{2}-\d{2}$/.test(local_today)
    ? local_today
    : new Date().toISOString().split("T")[0];
  const currentDate = date || serverToday;
  const attendanceDates = currentView === "attendance" ? await getAttendanceDates(supabase) : [];

  const { data: people } = await supabase
    .from("people")
    .select(`
    *,
    attendance_logs:attendance_logs(count)
  `)
    .order("created_at", { ascending: false });

  const { data: initialLogs } = await supabase
    .from("attendance_logs")
    .select("person_id")
    .eq("created_at", currentDate);

  const formattedPeople = people?.map(person => ({
    ...person,
    attendance_count: person.attendance_logs?.[0]?.count ?? 0
  }));

  const { data: appSettings } = await supabase
    .from('app_settings')
    .select('key, value')
    .in('key', ['min_age_member', 'min_age_leader', 'max_age_member', 'max_age_leader']);

  // 1. Convertimos el arreglo de objetos a un objeto plano: { min_age_leader: 21, ... }
  const settingsMap = Object.fromEntries((appSettings ?? []).map((item) => [item.key, item.value]));

  // 2. Extraemos el rango para cada rol con valores por defecto seguros
  const rangeMember = {
    min: Number(settingsMap.min_age_member ?? 0),
    max: Number(settingsMap.max_age_member ?? 120),
  };

  const rangeLeader = {
    min: Number(settingsMap.min_age_leader ?? 0),
    max: Number(settingsMap.max_age_leader ?? 120),
  };

  return (
    <div className={`min-h-screen bg-zinc-50 p-6 md:p-12 dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 ${currentView === "attendance" ? "print:min-h-0 print:bg-white print:p-0 print:text-black" : ""}`}>
      <HomeClientShell
        currentView={currentView}
        currentDate={currentDate}
        serverToday={serverToday}
        people={formattedPeople || []}
        initialLogs={initialLogs || []}
        attendanceDates={attendanceDates}
        isAdminOrSuperAdmin={isAdminOrSuperAdmin}
        user={user ? { id: user.id, email: user.email || undefined } : null}
        userName={userName}
        userRole={userRole}
        profileName={profileData?.full_name || ""}
        profileEmail={profileData?.email || user?.email || ""}
        rangeMember={rangeMember}
        rangeLeader={rangeLeader}
      />
    </div>
  );
}