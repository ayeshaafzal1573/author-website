import { ScrollScene } from "@/components/motion/scroll-scene";
import { cn } from "@/lib/utils";

/** Words light up one by one as the paragraph scrolls through the viewport. */
export function ScrollText({ text, className }: { text: string; className?: string }) {
  const words = text.split(/\s+/).filter(Boolean);
  return (
    <ScrollScene mode="pass" level="subtle" className="scroll-text">
      <p className={cn(className)} style={{ "--n": words.length } as React.CSSProperties}>
        {words.map((word, i) => (
          <span key={i} style={{ "--i": i } as React.CSSProperties}>
            {word}{" "}
          </span>
        ))}
      </p>
    </ScrollScene>
  );
}
