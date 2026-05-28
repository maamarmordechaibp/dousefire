import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const DEMO_USERS = [
  { email: "james@dousefire.co", password: "password123", full_name: "James Mitchell", role: "admin" },
  { email: "sarah@dousefire.co", password: "password123", full_name: "Sarah Chen", role: "manager" },
  { email: "mike@dousefire.co", password: "password123", full_name: "Mike Rodriguez", role: "technician" },
  { email: "lisa@dousefire.co", password: "password123", full_name: "Lisa Thompson", role: "technician" },
  { email: "david@dousefire.co", password: "password123", full_name: "David Park", role: "manager" },
  { email: "3762437@gmail.com", password: "Admin@2026!", full_name: "System Admin", role: "admin" },
];

const ASSETS = [
  { id: "a0000000-0000-4000-a000-000000000001", name: "Fire Extinguisher FE-301" },
  { id: "a0000000-0000-4000-a000-000000000002", name: "Sprinkler System SP-112" },
  { id: "a0000000-0000-4000-a000-000000000003", name: "Fire Alarm FA-089" },
  { id: "a0000000-0000-4000-a000-000000000004", name: "Hydrant HY-022" },
  { id: "a0000000-0000-4000-a000-000000000005", name: "Fire Hose FH-156" },
  { id: "a0000000-0000-4000-a000-000000000006", name: "Extinguisher FE-255" },
  { id: "a0000000-0000-4000-a000-000000000007", name: "Sprinkler SP-098" },
  { id: "a0000000-0000-4000-a000-000000000008", name: "Extinguisher FE-180" },
];

const INSPECTIONS = [
  { asset_idx: 0, inspector_idx: 2, scheduled_date: "2026-05-28", status: "scheduled", inspection_type: "Monthly Check", rating: null, findings: "" },
  { asset_idx: 1, inspector_idx: 3, scheduled_date: "2026-05-29", status: "scheduled", inspection_type: "Quarterly Test", rating: null, findings: "" },
  { asset_idx: 0, inspector_idx: 2, scheduled_date: "2026-05-20", completed_date: "2026-05-20", status: "completed", inspection_type: "Monthly Check", rating: "pass", findings: "All seals intact, pressure in green zone. No visible damage." },
  { asset_idx: 2, inspector_idx: 3, scheduled_date: "2026-05-15", completed_date: "2026-05-16", status: "completed", inspection_type: "Annual Inspection", rating: "needs_attention", findings: "Battery backup needs replacement. Control panel showing intermittent error on zone 3." },
  { asset_idx: 3, inspector_idx: 2, scheduled_date: "2026-05-10", completed_date: "2026-05-10", status: "completed", inspection_type: "Semi-Annual", rating: "pass", findings: "Flow rate within norms. Valve operation smooth. No leaks detected." },
  { asset_idx: 4, inspector_idx: 3, scheduled_date: "2026-05-05", completed_date: "2026-05-06", status: "completed", inspection_type: "Annual Test", rating: "pass", findings: "Pressure test passed. Couplings in good condition. Hose shows normal wear." },
  { asset_idx: 5, inspector_idx: 2, scheduled_date: "2026-05-01", completed_date: "2026-05-01", status: "completed", inspection_type: "Monthly Check", rating: "fail", findings: "Pressure gauge in red zone. Tamper seal broken. Unit needs immediate replacement." },
  { asset_idx: 6, inspector_idx: 3, scheduled_date: "2026-04-28", completed_date: "2026-04-28", status: "completed", inspection_type: "Quarterly Test", rating: "pass", findings: "All heads clear, water flow test passed. Control valves in open position." },
  { asset_idx: 7, inspector_idx: 2, scheduled_date: "2026-05-22", status: "overdue", inspection_type: "Monthly Check", rating: null, findings: "" },
];

const REPORTS = [
  { name: "Monthly Inspection Summary", generated_by_idx: 1, report_type: "inspection", format: "PDF", size: "1.2 MB", created_date: "2026-05-15" },
  { name: "Compliance Audit Report", generated_by_idx: 0, report_type: "compliance", format: "PDF", size: "2.4 MB", created_date: "2026-04-28" },
  { name: "Asset Condition Report", generated_by_idx: 4, report_type: "summary", format: "PDF", size: "3.1 MB", created_date: "2026-03-10" },
  { name: "Q1 Safety Audit", generated_by_idx: 1, report_type: "compliance", format: "PDF", size: "4.5 MB", created_date: "2026-03-31" },
];

Deno.serve(async (_req: Request) => {
  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const results: string[] = [];
    const userIds: Record<string, string> = {};

    // Create demo users
    for (const user of DEMO_USERS) {
      const { data: existingUsers } = await supabase.auth.admin.listUsers();
      const exists = existingUsers?.users?.find((u: any) => u.email === user.email);

      if (exists) {
        userIds[user.email] = exists.id;
        // Ensure profile has correct role
        await supabase.from("profiles").update({ role: user.role, email: user.email }).eq("id", exists.id);
        results.push(`User ${user.email} already exists, role ensured.`);
        continue;
      }

      const { data, error } = await supabase.auth.admin.createUser({
        email: user.email,
        password: user.password,
        email_confirm: true,
        user_metadata: { full_name: user.full_name },
      });

      if (error) {
        results.push(`Failed to create ${user.email}: ${error.message}`);
        continue;
      }

      if (data.user) {
        userIds[user.email] = data.user.id;
        // Update profile with correct role
        await supabase.from("profiles").update({ role: user.role, email: user.email }).eq("id", data.user.id);
        results.push(`Created user: ${user.email} (${user.role})`);
      }
    }

    // Seed inspections (only if table empty)
    const { count: inspCount } = await supabase.from("inspections").select("*", { count: "exact", head: true });
    if (inspCount === 0) {
      for (const insp of INSPECTIONS) {
        const assetId = ASSETS[insp.asset_idx].id;
        const inspectorEmail = DEMO_USERS[insp.inspector_idx].email;
        const inspectorId = userIds[inspectorEmail];

        const { error } = await supabase.from("inspections").insert({
          asset_id: assetId,
          inspector_id: inspectorId || null,
          scheduled_date: insp.scheduled_date,
          completed_date: insp.completed_date || null,
          status: insp.status,
          inspection_type: insp.inspection_type,
          rating: insp.rating,
          findings: insp.findings,
        });

        if (error) {
          results.push(`Failed to insert inspection: ${error.message}`);
        } else {
          results.push(`Inserted inspection for ${ASSETS[insp.asset_idx].name}`);
        }
      }
    } else {
      results.push(`Inspections table already has ${inspCount} records, skipped.`);
    }

    // Seed reports (only if table empty)
    const { count: rptCount } = await supabase.from("reports").select("*", { count: "exact", head: true });
    if (rptCount === 0) {
      for (const rpt of REPORTS) {
        const generatedByEmail = DEMO_USERS[rpt.generated_by_idx].email;
        const generatedById = userIds[generatedByEmail];

        const { error } = await supabase.from("reports").insert({
          generated_by: generatedById || null,
          report_type: rpt.report_type,
          name: rpt.name,
          format: rpt.format,
          size: rpt.size,
          created_at: new Date(rpt.created_date).toISOString(),
        });

        if (error) {
          results.push(`Failed to insert report ${rpt.name}: ${error.message}`);
        } else {
          results.push(`Inserted report: ${rpt.name}`);
        }
      }
    } else {
      results.push(`Reports table already has ${rptCount} records, skipped.`);
    }

    return new Response(JSON.stringify({ success: true, results }), {
      headers: { "Content-Type": "application/json" },
    });
  } catch (err: any) {
    return new Response(JSON.stringify({ success: false, error: err.message }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
});
