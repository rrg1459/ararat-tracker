import type { createClient } from "../utils/supabase";

export interface AttendanceLogForAdmin {
  id: number;
  created_at: string;
  person_id: number;
  people: {
    person_type: string;
    is_first_time_visitor: boolean;
  };
  registered_by: number | null;
  notes: string | null;
  [key: string]: unknown;
}

export async function getAllAttendanceLogs(
  supabase: Awaited<ReturnType<typeof createClient>>,
): Promise<AttendanceLogForAdmin[]> {
  const pageSize = 1000;
  const logs: AttendanceLogForAdmin[] = [];

  for (let from = 0; ; from += pageSize) {
    const { data, error } = await supabase
      .from("attendance_logs")
      .select(`
        *,
        people!inner (
          person_type,
          is_first_time_visitor
        )
      `)
      .order("created_at", { ascending: false })
      .range(from, from + pageSize - 1);

    if (error) {
      throw new Error("No se pudieron consultar todos los registros de asistencia.");
    }

    const page = data ?? [];
    logs.push(...page);
    if (page.length < pageSize) break;
  }

  return logs;
}
