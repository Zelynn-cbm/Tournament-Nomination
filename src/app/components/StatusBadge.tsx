import { cn } from "../components/ui/utils";

interface StatusBadgeProps {
  status: "open" | "ongoing" | "finished" | "upcoming";
  className?: string;
}

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const variants = {
    open: "bg-[#10b981]/20 text-[#10b981] border-[#10b981]/50",
    ongoing: "bg-[#00d4ff]/20 text-[#00d4ff] border-[#00d4ff]/50",
    finished: "bg-muted/50 text-muted-foreground border-border",
    upcoming: "bg-[#a855f7]/20 text-[#a855f7] border-[#a855f7]/50",
  };

  const labels = {
    open: "Open",
    ongoing: "Ongoing",
    finished: "Finished",
    upcoming: "Upcoming",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border",
        variants[status],
        className
      )}
    >
      <span className="relative flex h-2 w-2 mr-1.5">
        {(status === "open" || status === "ongoing") && (
          <>
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 bg-current"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-current"></span>
          </>
        )}
        {(status === "finished" || status === "upcoming") && (
          <span className="relative inline-flex rounded-full h-2 w-2 bg-current"></span>
        )}
      </span>
      {labels[status]}
    </span>
  );
}
