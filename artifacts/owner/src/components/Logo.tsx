import { Link } from "wouter";

export function Logo({ size = "md" }: { size?: "sm" | "md" | "lg" }) {
  const sizes = {
    sm: { box: "h-7 w-7 text-sm", text: "text-base" },
    md: { box: "h-9 w-9 text-base", text: "text-lg" },
    lg: { box: "h-11 w-11 text-xl", text: "text-2xl" },
  } as const;
  const s = sizes[size];
  return (
    <Link href="/">
      <div className="flex items-center gap-2 cursor-pointer">
        <div
          className={`${s.box} rounded-lg gradient-cyan flex items-center justify-center font-bold text-[#0A0E1A] glow-cyan-soft`}
          aria-hidden
        >
          MB
        </div>
        <span className={`${s.text} font-bold tracking-tight`}>
          Movie<span className="text-[#1FB6E0]">Builder</span>
        </span>
      </div>
    </Link>
  );
}
