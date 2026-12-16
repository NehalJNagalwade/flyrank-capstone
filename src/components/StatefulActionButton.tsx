import React, { useEffect, useRef, useState } from "react";
import { AlertCircle, ArrowUp, Check, Loader2 } from "lucide-react";

export type ActionButtonState =
  | "idle"
  | "loading"
  | "success"
  | "error";

export type ButtonVisualState =
  | "idle"
  | "hover"
  | "loading"
  | "success"
  | "error"
  | "disabled";

interface StatefulActionButtonProps {
  state?: ActionButtonState;
  disabled?: boolean;
  type?: "button" | "submit" | "reset";
  variant?: "primary" | "pill" | "compact";
  idleLabel?: string;
  loadingLabel?: string;
  successLabel?: string;
  errorLabel?: string;
  idleIcon?: React.ReactNode;
  ariaLabel?: string;
  className?: string;
  onClick?: (event: React.MouseEvent<HTMLButtonElement>) => void;
  onBlockedClick?: () => void;
  onVisualStateChange?: (visualState: ButtonVisualState) => void;
}

export const StatefulActionButton: React.FC<StatefulActionButtonProps> = ({
  state = "idle",
  disabled = false,
  type = "button",
  variant = "primary",
  idleLabel = "Run Action",
  loadingLabel = "Processing...",
  successLabel = "Done",
  errorLabel = "Failed",
  idleIcon,
  ariaLabel,
  className = "",
  onClick,
  onBlockedClick,
  onVisualStateChange,
}) => {
  const [isHoveredOrFocused, setIsHoveredOrFocused] = useState(false);
  const [isPressed, setIsPressed] = useState(false);
  const hoverTimerRef = useRef<number | null>(null);

  const visualState: ButtonVisualState = disabled
    ? "disabled"
    : state !== "idle"
      ? state
      : isHoveredOrFocused
        ? "hover"
        : "idle";

  useEffect(() => {
    onVisualStateChange?.(visualState);
  }, [visualState, onVisualStateChange]);

  useEffect(() => {
    return () => {
      if (hoverTimerRef.current !== null) {
        window.clearTimeout(hoverTimerRef.current);
      }
    };
  }, []);

  const isInteractionLocked = disabled || state === "loading";

  const handleMouseEnter = () => {
    if (hoverTimerRef.current !== null) {
      window.clearTimeout(hoverTimerRef.current);
      hoverTimerRef.current = null;
    }
    if (!disabled) {
      setIsHoveredOrFocused(true);
    }
  };

  const handleMouseLeave = () => {
    setIsPressed(false);
    if (hoverTimerRef.current !== null) {
      window.clearTimeout(hoverTimerRef.current);
    }
    hoverTimerRef.current = window.setTimeout(() => {
      setIsHoveredOrFocused(false);
      hoverTimerRef.current = null;
    }, 35);
  };

  const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    if (isInteractionLocked) {
      event.preventDefault();
      event.stopPropagation();
      onBlockedClick?.();
      return;
    }
    onClick?.(event);
  };

  const surfaceToneClass =
    visualState === "disabled"
      ? "cursor-not-allowed border border-neutral-200 bg-neutral-100 text-neutral-400 opacity-60 dark:border-[#262626] dark:bg-[#171717] dark:text-neutral-500"
      : visualState === "error"
        ? "border border-red-600 bg-red-600 text-white dark:border-red-500 dark:bg-red-500 dark:text-white"
        : visualState === "success"
          ? "border border-emerald-600 bg-emerald-600 text-white dark:border-emerald-500 dark:bg-emerald-500 dark:text-black"
          : visualState === "loading"
            ? "cursor-wait border border-neutral-900 bg-neutral-900 text-white dark:border-neutral-200 dark:bg-neutral-200 dark:text-black"
            : visualState === "hover"
              ? "border border-neutral-800 bg-neutral-800 text-white -translate-y-px dark:border-neutral-200 dark:bg-neutral-200 dark:text-black"
              : "border border-neutral-950 bg-neutral-950 text-white dark:border-white dark:bg-white dark:text-black";

  const pressTransformClass =
    !isInteractionLocked && isPressed ? "scale-[0.97]" : "scale-100";

  const showLabel = variant !== "compact";
  const sizeClass =
    variant === "compact"
      ? "h-8 min-w-8 rounded-full px-2.5 text-xs font-semibold"
      : variant === "pill"
        ? "h-8 min-w-[96px] rounded-full px-3.5 text-xs font-semibold"
        : "h-10 min-w-[172px] rounded-full px-5 text-xs font-semibold";

  const activeAccessibleLabel =
    ariaLabel ??
    (visualState === "loading"
      ? loadingLabel
      : visualState === "success"
        ? successLabel
        : visualState === "error"
          ? errorLabel
          : idleLabel);

  const renderLayer = (
    targetState: "idle" | "loading" | "success" | "error",
    content: React.ReactNode
  ) => {
    const isActive =
      targetState === "idle"
        ? visualState === "idle" ||
          visualState === "hover" ||
          visualState === "disabled"
        : visualState === targetState;

    return (
      <span
        aria-hidden={!isActive}
        className={`niex-state-layer col-start-1 row-start-1 inline-flex items-center justify-center gap-1.5 whitespace-nowrap ${
          isActive
            ? "pointer-events-auto opacity-100 translate-y-0 scale-100"
            : "pointer-events-none opacity-0 translate-y-1 scale-95"
        }`}
      >
        {content}
      </span>
    );
  };

  return (
    <button
      type={type}
      disabled={disabled}
      aria-disabled={isInteractionLocked || undefined}
      aria-busy={state === "loading" || undefined}
      aria-label={activeAccessibleLabel}
      data-state={visualState}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onFocus={() => !disabled && setIsHoveredOrFocused(true)}
      onBlur={() => {
        setIsPressed(false);
        setIsHoveredOrFocused(false);
      }}
      onPointerDown={() => !isInteractionLocked && setIsPressed(true)}
      onPointerUp={() => setIsPressed(false)}
      onPointerCancel={() => setIsPressed(false)}
      onClick={handleClick}
      className={`niex-btn-choreo relative inline-grid place-items-center overflow-hidden select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950 dark:focus-visible:outline-white ${sizeClass} ${surfaceToneClass} ${pressTransformClass} ${className}`}
    >
      {renderLayer(
        "idle",
        <>
          <span className="niex-morph-icon inline-flex shrink-0 items-center justify-center">
            {idleIcon ?? <ArrowUp className="h-4 w-4" aria-hidden="true" />}
          </span>
          {showLabel && <span>{idleLabel}</span>}
        </>
      )}

      {renderLayer(
        "loading",
        <>
          <Loader2
            className="niex-morph-icon h-4 w-4 shrink-0 animate-spin"
            aria-hidden="true"
          />
          {showLabel && <span>{loadingLabel}</span>}
        </>
      )}

      {renderLayer(
        "success",
        <>
          <Check
            className="niex-morph-icon h-4 w-4 shrink-0"
            aria-hidden="true"
          />
          {showLabel && <span>{successLabel}</span>}
        </>
      )}

      {renderLayer(
        "error",
        <>
          <AlertCircle
            className="niex-morph-icon h-4 w-4 shrink-0"
            aria-hidden="true"
          />
          {showLabel && <span>{errorLabel}</span>}
        </>
      )}
    </button>
  );
};
