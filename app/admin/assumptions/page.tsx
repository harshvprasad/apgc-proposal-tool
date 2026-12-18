import { requireAdmin } from "@/lib/auth";
import { allAssumptionVersions, flatten } from "@/lib/assumptions";
import { saveAssumptions } from "@/app/actions";
import Shell from "@/components/Shell";
import SimpleForm from "@/components/SimpleForm";

export const dynamic = "force-dynamic";

const group = (path: string) => path.split(".").slice(0, -1).join(" › ");

export default async function AssumptionsPage() {
  const admin = await requireAdmin();
  const versions = await allAssumptionVersions();
  const [current, previous] = versions;
  const flat = flatten(current.data);
  const prevFlat = previous ? flatten(previous.data) : {};
  const changed = previous ? Object.keys(flat).filter((k) => flat[k] !== prevFlat[k]) : [];
  const groups = new Map<string, string[]>();
  for (const k of Object.keys(flat)) {
    const g = group(k);
    groups.set(g, [...(groups.get(g) ?? []), k]);
  }
  const sources = current.data.sources ?? {};

  return (
    <Shell user={admin}>
      <h1 className="text-2xl font-semibold">Assumptions</h1>
      <p className="mb-5 text-sm text-body">
        Current version <b>{current.version}</b>, saved by {current.created_by} on {new Date(current.created_at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}. Saving creates a new version. Existing proposals keep the version they were made with.
      </p>

      {previous && (
        <div className="card mb-6">
          <h2 className="mb-2 font-semibold">Changes from {previous.version}</h2>
          {changed.length === 0 ? <p className="text-sm text-body">No value changes.</p> : (
            <div className="overflow-x-auto" role="region" aria-label="Changed values" tabIndex={0}><table className="t"><thead><tr><th scope="col">Value</th><th scope="col" className="text-right">Was</th><th scope="col" className="text-right">Now</th></tr></thead>
              <tbody>{changed.map((k) => <tr key={k}><td className="font-mono text-xs">{k}</td><td className="text-right">{String(prevFlat[k])}</td><td className="text-right font-semibold">{String(flat[k])}</td></tr>)}</tbody></table></div>
          )}
          <p className="mt-2 text-sm text-body">Note: {current.note}</p>
        </div>
      )}

      <SimpleForm action={saveAssumptions} submitLabel="Save as new version" pendingLabel="Saving…">
        {[...groups.entries()].map(([g, keys]) => (
          <fieldset key={g} className="card">
            <legend className="px-1 font-semibold">{g}</legend>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {keys.map((k) => (
                <label key={k} className="block">
                  <span className="label break-all font-mono">{k.split(".").pop()}</span>
                  {typeof flat[k] === "boolean" ? (
                    <select className="field" name={`v:${k}`} defaultValue={String(flat[k])}><option value="true">true</option><option value="false">false</option></select>
                  ) : (
                    <input className="field" name={`v:${k}`} type="number" step="any" defaultValue={String(flat[k])} required />
                  )}
                </label>
              ))}
            </div>
          </fieldset>
        ))}
        <div className="card space-y-3">
          <label className="block"><span className="label">Why are these values changing? (saved with the version)</span><input className="field" name="note" required minLength={5} /></label>
          <div className="text-xs text-body">
            <p className="font-semibold">Where the current values come from</p>
            {Object.entries(sources).map(([s, items]) => <p key={s} className="break-words"><span className="font-mono">{s}</span>: {(items as string[]).join(", ")}</p>)}
          </div>
        </div>
      </SimpleForm>

      <div className="card mt-6">
        <h2 className="mb-2 font-semibold">Version history</h2>
        <div className="overflow-x-auto" role="region" aria-label="Version history" tabIndex={0}><table className="t"><thead><tr><th scope="col">Version</th><th scope="col">Saved by</th><th scope="col">When</th><th scope="col">Note</th></tr></thead>
          <tbody>{versions.map((v) => <tr key={v.id}><td>{v.version}</td><td>{v.created_by}</td><td>{new Date(v.created_at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}</td><td className="wrap">{v.note}</td></tr>)}</tbody></table></div>
      </div>
    </Shell>
  );
}
