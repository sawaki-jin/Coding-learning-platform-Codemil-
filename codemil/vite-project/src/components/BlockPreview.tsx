import { useEffect, useRef } from "react";
import { Blockly } from "@/blockly/blocklyInstance";
import { KidTheme } from "@/blockly/kidTheme";

type BlockPreviewProps = {
    blockType: string;
    label?: string;
    fields?: Record<string, string>;
    colour?: string;
    width?: number;
    height?: number;
    scale?: number;
    onClick?: () => void;
};

export default function BlockPreview({
    blockType,
    label,
    fields,
    colour,
    width = 220,
    height = 60,
    scale = 1.0,
    onClick,
}: BlockPreviewProps) {
    const containerRef = useRef<HTMLDivElement | null>(null);

    const scaledWidth = width * scale;
    const scaledHeight = height * scale;

    useEffect(() => {
        const container = containerRef.current;
        if (!container) return;

        container.innerHTML = "";

        const workspace = Blockly.inject(container, {
        readOnly: true,
        scrollbars: false,
        theme: KidTheme,
        zoom: {
            controls: false,
            wheel: false,
            startScale: scale,
        },
        move: {
            scrollbars: false,
            drag: false,
            wheel: false,
        },
        });

        const anyBlockly = Blockly as any;

        if (blockType === "preview_text_print" && !anyBlockly.Blocks["preview_text_print"]) {
        const define =
            anyBlockly.common?.defineBlocksWithJsonArray ??
            anyBlockly.defineBlocksWithJsonArray;
        if (define) {
            define([
            {
                type: "preview_text_print",
                message0: "%1",
                args0: [
                {
                    type: "field_label_serializable",
                    name: "LABEL",
                    text: "を表示",
                },
                ],
                previousStatement: null,
                nextStatement: null,
                colour: 0,
            },
            ]);
        }
        }

        const block = workspace.newBlock(blockType);

        if (fields) {
        Object.entries(fields).forEach(([name, value]) => {
            block.setFieldValue(value, name);
        });
        }
        if (blockType === "preview_text_print" && label) {
        block.setFieldValue(label, "LABEL");
        }
        if (colour) {
        block.setColour(colour);
        }

        block.initSvg();
        block.render();

        block.moveBy(10 * scale, 10 * scale);

        const bg = container.getElementsByClassName(
        "blocklyMainBackground"
        )[0] as SVGRectElement | undefined;
        if (bg) {
        bg.style.fill = "transparent";
        bg.style.stroke = "none";
        bg.style.strokeWidth = "0";
        }
        const svg = container.querySelector(
        "svg.blocklySvg, svg.blocklyWorkspaceSvg"
        ) as SVGSVGElement | null;
        if (svg) {
        svg.style.background = "transparent";
        svg.style.backgroundColor = "transparent";
        }

        let handler: ((e: MouseEvent) => void) | null = null;
        if (onClick) {
        const root =
            (block as any).getSvgRoot?.() ??
            (block as any).svgGroup_;
        if (root) {
            handler = (e: MouseEvent) => {
            e.stopPropagation();
            onClick();
            };
            root.style.cursor = "pointer";
            root.addEventListener("click", handler);
        }
        }

        return () => {
        if (onClick) {
            const root =
            (block as any).getSvgRoot?.() ??
            (block as any).svgGroup_;
            if (root && handler) {
            root.removeEventListener("click", handler);
            }
        }
        workspace.dispose();
        };
    }, [blockType, label, colour, scale, JSON.stringify(fields), !!onClick]);

    return (
        <div
        ref={containerRef}
        className="block-preview"
        style={{
            width: scaledWidth,
            height: scaledHeight,
            background: "transparent",
            border: "none",
        }}
        />
    );
}