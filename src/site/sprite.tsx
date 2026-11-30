import { type PetConfig, spritePaths } from "@/engine/model";
import type { Pose } from "@/engine/sprites";

export function Sprite({
	config,
	pose = "sit",
	scale = 4,
	blink = false,
	className,
}: {
	config: Pick<PetConfig, "species" | "palette" | "accessory">;
	pose?: Pose;
	scale?: number;
	blink?: boolean;
	className?: string;
}) {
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
