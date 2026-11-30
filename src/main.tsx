import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { TooltipProvider } from "@/components/ui/tooltip";
import { App } from "./site/app";
import "./index.css";

const root = document.getElementById("root");
if (root)
	createRoot(root).render(
		<StrictMode>
			<TooltipProvider>
				<App />
			</TooltipProvider>
		</StrictMode>,
	);
