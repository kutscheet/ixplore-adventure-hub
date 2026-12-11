import { ArrowRight } from "lucide-react";
import { Button, type ButtonProps } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type InteractiveHoverButtonProps = Omit<ButtonProps, "children"> & {
  text: string;
  tone?: "primary" | "yellow";
};

export function InteractiveHoverButton({ text, tone = "primary", className, ...props }: InteractiveHoverButtonProps) {
  return (
    <Button
      variant="ghost"
      className={cn("ix-hover-button h-auto whitespace-normal rounded-full", `ix-hover-button--${tone}`, className)}
      {...props}
    >
      <span className="ix-hover-button__fill" aria-hidden="true" />
      <span className="ix-hover-button__label px-3">{text}</span>
      <span className="ix-hover-button__reveal" aria-hidden="true">
        <span>{text}</span><ArrowRight />
      </span>
    </Button>
  );
}