export default function ColorField({ label, value, onChange }) {
  return (
    <label className="flex items-center justify-between gap-2">
      <span className="text-[11.5px] font-medium text-muted-foreground">{label}</span>
      <span className="flex items-center gap-1.5">
        <span className="num text-[10.5px] uppercase text-muted-foreground">{value}</span>
        <input
          type="color"
          value={value || "#000000"}
          onChange={(event) => onChange(event.target.value)}
          aria-label={label}
          className="h-7 w-9 cursor-pointer rounded border border-border bg-card p-0.5"
        />
      </span>
    </label>
  );
}