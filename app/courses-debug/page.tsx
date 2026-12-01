
export const dynamic = "force-dynamic";
export const revalidate = 0;

type RecordData = Record<string, unknown>;

function getValue(record: RecordData, ...keys: string[]) {
  for (const key of keys) {
    if (record[key] !== undefined && record[key] !== null) {
      return record[key];
    }
  }
  return undefined;
}

function asRecord(value: unknown): RecordData | null {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return value as RecordData;
  }
  return null;
}

function show(value: unknown): string {
  if (value === undefined || value === null || value === "") return "—";
  return typeof value === "object" ? JSON.stringify(value) : String(value);
}

export default async function CoursesDebugPage() {
  const apiUrl = process.env.TATHSCHOOL_API_URL;
  const apiKey = process.env.TATHSCHOOL_API_KEY;

  let httpStatus = "Not requested";
  let payloadShape = "—";
  let apiConnected = false;
  let error = "";
  let records: unknown[] = [];

  if (!apiUrl) {
    error = "TATHSCHOOL_API_URL is missing.";
  } else {
    try {
      const response = await fetch(apiUrl, {
        headers: apiKey
          ? { Authorization: `Bearer ${apiKey}` }
          : undefined,
        cache: "no-store",
      });

      httpStatus = String(response.status);
      apiConnected = response.ok;

      if (!response.ok) {
        error = `API returned HTTP ${response.status}.`;
      } else {
        const payload: unknown = await response.json();

        if (Array.isArray(payload)) {
          payloadShape = "Array";
          records = payload;
        } else {
          const object = asRecord(payload);

          if (object && Array.isArray(object.data)) {
            payloadShape = "Object → data[]";
            records = object.data;
          } else if (object && Array.isArray(object.courses)) {
            payloadShape = "Object → courses[]";
            records = object.courses;
          } else {
            payloadShape = "Unsupported response structure";
            error = "No data[] or courses[] array was found.";
          }
        }
      }
    } catch (err) {
      error = err instanceof Error ? err.message : "Unknown API error";
    }
  }

  const programCounts: Record<string, number> = {};

  const samples = records.slice(0, 10).map((item, index) => {
    const course = asRecord(item) ?? {};

    const programCode = show(
      getValue(course, "programCode", "program_code")
    );

    programCounts[programCode] =
      (programCounts[programCode] ?? 0) + 1;

    return {
      id: show(getValue(course, "id", "slug", "_id") ?? index),
      title: show(getValue(course, "title", "name")),
      programCode,
      status: show(
        getValue(course, "status", "courseStatus", "course_status")
      ),
      live: show(
        getValue(course, "isLive", "is_live", "live", "published")
      ),
    };
  });

  const aiCount = programCounts["ai-courses"] ?? 0;

  const diagnostics = [
    ["API URL configured", apiUrl ? "Yes" : "No"],
    ["API key configured", apiKey ? "Yes" : "No"],
    ["HTTP status", httpStatus],
    ["API connection", apiConnected ? "Successful" : "Failed"],
    ["Response format", payloadShape],
    ["Total courses returned", String(records.length)],
    ["AI courses found", String(aiCount)],
    ["Vercel environment", process.env.VERCEL_ENV ?? "Unknown"],
  ];

  return (
    <main className="min-h-screen bg-white px-5 py-12 text-slate-900 sm:px-10">
      <div className="mx-auto max-w-6xl space-y-8">

        <header>
          <p className="text-sm font-semibold uppercase tracking-widest text-amber-700">
            Temporary diagnostic
          </p>

          <h1 className="mt-3 text-4xl font-bold">
            Courses API Diagnostics
          </h1>

          <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-600">
            This page directly tests the TathSchool API without
            using the existing courses page fallback or cache.
            API credentials are never displayed.
          </p>
        </header>

        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {diagnostics.map(([label, value]) => (
            <div
              key={label}
              className="rounded-lg border border-slate-200 p-4"
            >
              <p className="text-xs text-slate-500">{label}</p>
              <p className="mt-2 break-words font-semibold">
                {value}
              </p>
            </div>
          ))}
        </section>

        {error && (
          <section className="rounded-lg border border-red-300 bg-red-50 p-4">
            <h2 className="font-semibold text-red-800">
              Diagnostic error
            </h2>
            <p className="mt-2 break-words text-sm text-red-700">
              {error}
            </p>
          </section>
        )}

        <section>
          <h2 className="mb-4 text-2xl font-bold">
            Programme breakdown
          </h2>

          {Object.keys(programCounts).length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b bg-slate-50">
                    <th className="p-3">Program code</th>
                    <th className="p-3">Count</th>
                  </tr>
                </thead>
                <tbody>
                  {Object.entries(programCounts).map(([code, count]) => (
                    <tr key={code} className="border-b">
                      <td className="p-3">{code}</td>
                      <td className="p-3">{count}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-sm text-slate-500">
              No programme codes returned.
            </p>
          )}
        </section>

        <section>
          <h2 className="mb-4 text-2xl font-bold">
            First 10 API records
          </h2>

          {samples.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[700px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b bg-slate-50">
                    <th className="p-3">ID</th>
                    <th className="p-3">Title</th>
                    <th className="p-3">Program code</th>
                    <th className="p-3">Status</th>
                    <th className="p-3">Live flag</th>
                  </tr>
                </thead>
                <tbody>
                  {samples.map((course) => (
                    <tr key={course.id} className="border-b">
                      <td className="p-3">{course.id}</td>
                      <td className="p-3">{course.title}</td>
                      <td className="p-3">{course.programCode}</td>
                      <td className="p-3">{course.status}</td>
                      <td className="p-3">{course.live}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-sm text-slate-500">
              No course records available.
            </p>
          )}
        </section>

        <footer className="border-t pt-4 text-xs text-slate-500">
          Diagnostic generated at {new Date().toISOString()}.
          Refresh to perform a fresh API request.
        </footer>

      </div>
    </main>
  );
    }
              
