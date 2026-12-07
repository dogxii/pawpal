import { cn } from "@pawkit/ui";
import { type Look, spritePaths } from "@/engine/model";
import { packDisplayHeight, packFrame } from "@/engine/pack";
import type { Pose } from "@/engine/sprites";

export function Sprite({
	config,
	pose = "sit",
	scale = 4,
	blink = false,
	className,
}: {
	config: Look;
	pose?: Pose;
	scale?: number;
	blink?: boolean;
	className?: string;
}) {
	if (config.pack) {
		const p = config.pack;
		const w = Math.max(16, Math.round(16 * scale));
		const h = packDisplayHeight(p, w);
		const frame = packFrame(p, pose, blink);
		return (
			<span
				aria-hidden
				className={cn("block overflow-hidden", className)}
				style={{ width: w, height: h }}
			>
				<img
					src={p.sheet}
					alt=""
					draggable={false}
					style={{
						display: "block",
						width: w * p.frames,
						height: h,
						maxWidth: "none",
						imageRendering: p.pixelated ? "pixelated" : "auto",
						translate: `${-frame * w}px 0`,
					}}
				/>
			</span>
		);
	}
	const r = spritePaths(config, pose, blink);
	return (
		<svg
			width={r.width * scale}
			height={r.height * scale}
			viewBox={`0 ${-r.top} ${r.width} ${r.height}`}
			shapeRendering="crispEdges"
			aria-hidden
			className={className}
			style={{ display: "block" }}
		>
			{r.paths.map((p) => (
				<path key={p.fill} d={p.d} fill={p.fill} />
			))}
		</svg>
	);
}
