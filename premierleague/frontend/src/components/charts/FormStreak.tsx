"use client";

export default function FormStreak({ form }: { form: string[] }) {
  const colors: Record<string, string> = {
    W: "bg-[var(--green)]",
    D: "bg-[var(--yellow)]",
    L: "bg-[var(--red)]",
  };

  return (
    <div className="flex gap-1">
      {form.map((r, i) => (
        <span
          key={i}
          className={`w-5 h-5 rounded-sm flex items-center justify-center text-[10px] font-bold text-white ${colors[r] || "bg-gray-600"}`}
          title={r === "W" ? "Win" : r === "D" ? "Draw" : "Loss"}
        >
          {r}
        </span>
      ))}
    </div>
  );
}
