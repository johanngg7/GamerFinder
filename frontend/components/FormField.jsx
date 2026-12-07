"use client";

export default function FormField({ label, id, hint, error, as = "input", children, ...props }) {
  const className = error ? "input input-error" : "input";

  let field;
  if (as === "select") {
    field = <select id={id} className={className} {...props}>{children}</select>;
  } else if (as === "textarea") {
    field = <textarea id={id} className={className} {...props} />;
  } else {
    field = <input id={id} className={className} {...props} />;
  }

  return (
    <div className="field">
      <label htmlFor={id} className="field-label">{label}</label>
      {field}
      {hint && !error && <p className="field-hint">{hint}</p>}
      {error && <p className="field-error">{error}</p>}
    </div>
  );
}