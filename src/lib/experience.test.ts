import { describe, it, expect } from "vitest";
import { buildRoute, emptyAnswers, labs } from "./experience";
import { hotspotIcon } from "./experience-icons";
import instructions from "../assets/technology-instructions.png.asset.json";
import robotarm from "../assets/technology-robotarm.png.asset.json";
import twin from "../assets/technology-twin.png.asset.json";
import xrLab from "../assets/technology-xr-lab.png.asset.json";

describe("buildRoute", () => {
  it("puts the robotics lab first for staff shortage + robotics", () => {
    const r = buildRoute({ ...emptyAnswers, sector: "metaal", challenge: "personeel", techs: ["robotica"] });
    expect(r[0]?.lab.id).toBe("robotics");
  });
  it("matches a typed challenge about staff shortage to robotics", () => {
    const r = buildRoute({ ...emptyAnswers, challenge: "We hebben een groot tekort aan personeel" });
    expect(r[0]?.lab.id).toBe("robotics");
  });
  it("always includes all four labs", () => {
    expect(buildRoute(emptyAnswers)).toHaveLength(4);
  });
  it("uses products and work activities when ordering the personal route", () => {
    const r = buildRoute({ ...emptyAnswers, products: "Wij maken prototypes en ontwerpen nieuwe meubels" });
    expect(r[0]?.lab.id).toBe("ushape");
    expect(r[0]?.reasons).toContain("Past bij jullie werkzaamheden (ontwerp en prototyping)");
  });
  it("numbers U-Shape instructions 1 left, robotarm 2 middle and twin 3 right", () => {
    const spots = labs.find((lab) => lab.id === "ushape")?.hotspots;
    expect(spots?.[0]).toMatchObject({ id: "screens", yaw: -55, pitch: -8 });
    expect(spots?.[1]).toMatchObject({ id: "ushape-robotarm", yaw: 0, pitch: 2 });
    expect(spots?.[2]).toMatchObject({ id: "ushape-twin", yaw: 55, pitch: -6 });
  });
});

describe("hotspotIcon", () => {
  it("gives the U-Shape points their own symbols", () => {
    expect(hotspotIcon("ushape", "screens")).toBe(instructions.url);
    expect(hotspotIcon("ushape", "ushape-robotarm")).toBe(robotarm.url);
    expect(hotspotIcon("ushape", "ushape-twin")).toBe(twin.url);
  });

  it("gives every tour point a symbol", () => {
    const without = labs
      .flatMap((lab) => lab.hotspots.filter((h) => !hotspotIcon(lab.id, h.id)).map((h) => `${lab.id}:${h.id}`))
      .sort();
    expect(without).toEqual([]);
  });

  it("gives learning and sensors their own distinct symbols", () => {
    expect(hotspotIcon("robotics", "learn")).toBe("/icons/tour-learn.svg");
    expect(hotspotIcon("data", "iot")).toBe("/icons/tour-iot.svg");
  });

  it("shows the lab symbols at the start point", () => {
    expect(hotspotIcon("hub", "xr")).toBe(xrLab.url);
  });
});
