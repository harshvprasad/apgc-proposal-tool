import type { FormState } from "@/app/actions";

export default function Messages({ state }: { state: FormState }) {
  if (!state) return null;
  const errors = [state.error, ...(state.errors ?? [])].filter(Boolean) as string[];
  return (
    <div className="space-y-2">
      {errors.length > 0 && (
        <div role="alert" className="space-y-2">
          {errors.map((e) => <p key={e} className="err">{e}</p>)}
        </div>
      )}
      {state.ok && <p role="status" className="ok">{state.ok}</p>}
    </div>
  );
}
