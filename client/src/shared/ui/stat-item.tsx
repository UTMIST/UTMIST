"use client";
import { useEffect, useState } from "react";
import { useInView } from "react-intersection-observer";

export interface StatItemProps {
    number: string;
    description: string;
    className?: string;
    numberClassName?: string;
    descriptionClassName?: string;
}

export function StatItem({
    number,
    description,
    className = "stat-item",
    numberClassName = "stat-number",
    descriptionClassName = "stat-description",
}: StatItemProps) {
    const targetNumber = parseInt(number.replace(/\D/g, "")); // e.g., 100 from "100+"
    const [progress, setProgress] = useState(1);
    const { ref, inView } = useInView({ triggerOnce: true, fallbackInView: true });

    useEffect(() => {
        if (!inView) return;

        const motion = window.matchMedia?.("(prefers-reduced-motion: reduce)");
        if (motion?.matches) return;

        const duration = 1500;
        const startTime = performance.now();

        let frame: number;
        const animate = (currentTime: number) => {
            const elapsed = currentTime - startTime;
            const fraction = Math.min(Math.max(elapsed / duration, 0), 1);
            setProgress(fraction);

            if (fraction < 1) {
                frame = requestAnimationFrame(animate);
            }
        };

        const finish = () => {
            cancelAnimationFrame(frame);
            setProgress(1);
        };
        frame = requestAnimationFrame(animate);
        motion?.addEventListener("change", finish);
        return () => {
            cancelAnimationFrame(frame);
            motion?.removeEventListener("change", finish);
        };
    }, [inView, targetNumber]);

    return (
        <div className={className} ref={ref}>
            <span className="sr-only">{number}</span>
            <p aria-hidden="true" className={numberClassName}>
                {Math.floor(progress * targetNumber)}
                {/\+$/.test(number) && "+"}
            </p>
            <p className={descriptionClassName}>{description}</p>
        </div>
    );
}
