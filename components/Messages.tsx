import type { FormState } from "@/app/actions";

export default function Messages({ state }: { state: FormState }) {
  if (!state) return null;
  return (
    <div className="space-y-2">
      {state.error && <p className="err">{state.error}</p>}
      {state.errors?.map((e) => <p key={e} className="err">{e}</p>)}
      {state.ok && <p className="ok">{state.ok}</p>}
    </div>
  );
}
