import { describe, it, expect } from "vitest";
import { buildRoute, emptyAnswers, labs } from "./experience";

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
  it("places U-Shape robotarm in the middle and instructions on the right without renumbering", () => {
    const spots = labs.find((lab) => lab.id === "ushape")?.hotspots;
    expect(spots?.[1]).toMatchObject({ id: "ushape-robotarm", yaw: 0, pitch: 2 });
    expect(spots?.[2]).toMatchObject({ id: "screens", yaw: 55, pitch: -8 });
  });
});
