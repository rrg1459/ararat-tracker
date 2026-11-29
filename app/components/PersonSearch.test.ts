import { describe, expect, it } from "vitest";
import { filterPeopleBySearch, isPersonSearchActive } from "./PersonSearch";

describe("filterPeopleBySearch", () => {
  const people = [
    { first_name: "José", last_name: "Muñoz", id_number: "V-123" },
    { first_name: "Jose", last_name: "García", id_number: null },
    { first_name: "Luis", last_name: "Mora", id_number: "V-456" },
  ];

  it("finds accented and unaccented names with either spelling", () => {
    expect(filterPeopleBySearch(people, "jose")).toEqual(people.slice(0, 2));
    expect(filterPeopleBySearch(people, "JOSÉ")).toEqual(people.slice(0, 2));
    expect(filterPeopleBySearch(people, "Garci\u0301a")).toEqual([people[1]]);
  });

  it("keeps ñ distinct from n and still searches identification numbers", () => {
    expect(filterPeopleBySearch(people, "muño")).toEqual([people[0]]);
    expect(filterPeopleBySearch(people, "muno")).toEqual([]);
    expect(filterPeopleBySearch(people, "456")).toEqual([people[2]]);
  });

  it("requires three characters even when accents are decomposed", () => {
    expect(isPersonSearchActive("e\u0301l")).toBe(false);
    expect(filterPeopleBySearch(people, "e\u0301l")).toEqual(people);
  });
});
