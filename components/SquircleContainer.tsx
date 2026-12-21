import React, { useState, useRef, useLayoutEffect } from 'react';
import { squirclePath } from '../utils/squircle';

interface SquircleProps {
    children: React.ReactNode;
    className?: string;
    /** Classes for the shape's fill, which is currentColor: set it with text- classes. */
    bgClassName?: string;
    /** The radius a plain rounded corner would have; see traceSquircle. */
    cornerRadius?: number;
    backgroundColor?: string;
    /** Which step of the shadow scale the shape casts. */
    shadow?: 'none' | 'mid' | 'high';
    /** An outline drawn inside the shape's edge, like a CSS border. */
    strokeWidth?: number;
    /** Classes for the outline's colour, such as stroke-line. */
    strokeClassName?: string;
    dashed?: boolean;
    /** Clip the content to the shape, for content that scrolls or fills the edges. */
    clip?: boolean;
}

// The same values as --shadow-mid and --shadow-high in index.css, written as
// drop-shadow filters because the shape is an SVG path, not a box.
export const SHADOW_FILTER = {
    none: undefined,
    mid: 'drop-shadow(0 8px 12px rgba(0, 0, 0, 0.16))',
    high: 'drop-shadow(0 20px 24px rgba(0, 0, 0, 0.28))'
};

export const SquircleContainer: React.FC<SquircleProps> = ({
    children,
    className = "",
    bgClassName = "",
    cornerRadius = 48, // Default ~3rem
    backgroundColor,
    shadow = 'none',
    strokeWidth = 0,
    strokeClassName = "",
    dashed = false,
    clip = false
}) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const [dims, setDims] = useState({ w: 0, h: 0 });

    const updateSize = () => {
        if (containerRef.current) {
            setDims({
                w: containerRef.current.offsetWidth,
                h: containerRef.current.offsetHeight
            });
        }
    };

    // Observe resize
    useLayoutEffect(() => {
        updateSize();
        const observer = new ResizeObserver(() => updateSize());
        if (containerRef.current) {
            observer.observe(containerRef.current);
        }
        return () => observer.disconnect();
    }, []);

    const pathData = squirclePath(dims.w, dims.h, cornerRadius);
    // The outline is centred on its path, so its path is inset by half its width
    const strokePath = strokeWidth > 0 ? squirclePath(dims.w, dims.h, cornerRadius, strokeWidth / 2) : '';

    return (
        <div className={`relative ${className}`} ref={containerRef}>
            {/* Background layer. Until the box has been measured there is no
                path to draw, so a plain rounded rectangle stands in for it:
                the shape never appears without a background. */}
            {dims.w > 0 ? (
                <svg
                    className={`absolute inset-0 w-full h-full pointer-events-none overflow-visible transition-colors duration-200 ${bgClassName}`}
                    style={{ filter: SHADOW_FILTER[shadow] }}
                >
                    <path d={pathData} fill={backgroundColor || "currentColor"} />
                    {strokePath && (
                        <path
                            d={strokePath}
                            fill="none"
                            strokeWidth={strokeWidth}
                            strokeDasharray={dashed ? '6 6' : undefined}
                            className={`transition-colors duration-200 ${strokeClassName}`}
                        />
                    )}
                </svg>
            ) : (
                <div
                    className={`absolute inset-0 pointer-events-none ${bgClassName}`}
                    style={{ borderRadius: cornerRadius, backgroundColor: backgroundColor || 'currentColor' }}
                />
            )}

            {/* Content layer, above the shape */}
            <div
                className="relative z-10 h-full w-full"
                style={clip && pathData ? { clipPath: `path("${pathData}")` } : undefined}
            >
                {children}
            </div>
        </div>
    );
};
