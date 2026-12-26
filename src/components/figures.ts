import type { ProjectId } from "../data/site";
import sarlock from "../assets/figs/sarlock-map.webp";
import asl from "../assets/figs/asl-app.webp";
import bloodbank from "../assets/figs/ui-bloodbank.webp";
import campus from "../assets/figs/campus-notes.webp";
import diabetes from "../assets/figs/ui-diabetes.webp";

export const figures: Record<ProjectId, ImageMetadata> = { sarlock, asl, bloodbank, campus, diabetes };
