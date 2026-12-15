import robotica from "@/assets/technology-robotica.png.asset.json";
import ai from "@/assets/technology-ai.png.asset.json";
import vr from "@/assets/technology-vr.png.asset.json";
import ar from "@/assets/technology-ar.png.asset.json";
import print from "@/assets/technology-3dprint.png.asset.json";
import twin from "@/assets/technology-twin.png.asset.json";
import xrLab from "@/assets/technology-xr-lab.png.asset.json";
import roboticsLab from "@/assets/technology-robotics-lab.png.asset.json";
import ushapeLab from "@/assets/technology-ushape-lab.png.asset.json";
import dataLab from "@/assets/technology-data-lab.png.asset.json";
import instructions from "@/assets/technology-instructions.png.asset.json";
import robotarm from "@/assets/technology-robotarm.png.asset.json";
import type { LabId, TechId } from "./experience";

export const technologyIcons: Record<TechId, string> = {
  robotica: robotica.url, ai: ai.url, vr: vr.url, ar: ar.url,
  "3dprint": print.url, twin: twin.url,
};

export const labIcons: Record<LabId, string> = {
  xr: xrLab.url, robotics: roboticsLab.url, ushape: ushapeLab.url, data: dataLab.url,
};

/** Symbool per genummerd tourpunt, keyed als `lab:punt`. */
const hotspotIcons: Record<string, string> = {
  "robotics:cobot": robotica.url,
  "robotics:vision": ai.url,
  "robotics:learn": "/icons/tour-learn.svg",
  "xr:vrtrain": vr.url,
  "xr:ar": ar.url,
  "xr:showroom": xrLab.url,
  "ushape:screens": instructions.url,
  "ushape:ushape-robotarm": robotarm.url,
  "ushape:ushape-twin": twin.url,
  "data:twin": twin.url,
  "data:ai": ai.url,
  "data:iot": "/icons/tour-iot.svg",
};

/**
 * Het symbool dat bij een genummerd punt hoort. Het startpunt toont labs en
 * krijgt daarom hun lab-symbool. Elk bestaand tourpunt heeft een eigen symbool.
 */
export function hotspotIcon(labId: string, hotspotId: string): string | undefined {
  if (labId === "hub") return labIcons[hotspotId as LabId];
  return hotspotIcons[`${labId}:${hotspotId}`];
}
