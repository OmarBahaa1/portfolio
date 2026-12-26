import type { ProjectId } from "../data/site";
import sarlock from "../assets/figs/sarlock-map.webp";
import asl from "../assets/figs/asl-app.webp";
import bloodbank from "../assets/figs/ui-bloodbank.webp";
import campus from "../assets/figs/campus-notes.webp";
import diabetes from "../assets/figs/ui-diabetes.webp";

export const figures: Record<ProjectId, ImageMetadata> = { sarlock, asl, bloodbank, campus, diabetes };

import camp from "../assets/figs/cert-ieee-camp.webp";
import space from "../assets/figs/cert-space-apps.webp";
import nti from "../assets/figs/nti-ml-cert.webp";
import type { Moment } from "../data/site";
export const certificates: Record<NonNullable<Moment["certificate"]>, ImageMetadata> = { "ieee-camp": camp, "space-apps": space, "nti-training": nti };
