import {
  attendeeDetailsDensityValues as vAttendeeDetailsDensityValues,
  blockSpacingValues as vBlockSpacingValues,
  buttonAlignmentValues as vButtonAlignmentValues,
  buttonStyleValues as vButtonStyleValues,
  buttonVariantValues as vButtonVariantValues,
  buttonWidthValues as vButtonWidthValues,
  calloutToneValues as vCalloutToneValues,
  dynamicBlockKinds as vDynamicBlockKinds,
  eventHeaderImagePositionValues as vEventHeaderImagePositionValues,
  eventHeaderModeValues as vEventHeaderModeValues,
  eventHeaderObjectFitValues as vEventHeaderObjectFitValues,
  headingLevelValues as vHeadingLevelValues,
  imageAlignmentValues as vImageAlignmentValues,
  imageWidthModeValues as vImageWidthModeValues,
} from "@runsheet/validation";
import { describe, expect, it } from "vitest";
import {
  attendeeDetailsDensityValues,
  blockSpacingValues,
  buttonAlignmentValues,
  buttonStyleValues,
  buttonVariantValues,
  buttonWidthValues,
  calloutToneValues,
  dynamicBlockKinds,
  eventHeaderImagePositionValues,
  eventHeaderModeValues,
  eventHeaderObjectFitValues,
  headingLevelValues,
  imageAlignmentValues,
  imageWidthModeValues,
} from "./enums";

// Set-equality (order-independent): the union TYPE only cares about membership.
// If validation adds/removes a value, the matching local union must change too,
// or this fails — the guard that lets us re-declare the unions without depending
// on the (zod-bearing) validation package at runtime.
const members = (values: readonly (string | number)[]): string[] =>
  [...values].map(String).sort();

describe("render-model enums stay in parity with @runsheet/validation", () => {
  it("heading levels", () => {
    expect(members(headingLevelValues)).toEqual(members(vHeadingLevelValues));
  });
  it("callout tones", () => {
    expect(members(calloutToneValues)).toEqual(members(vCalloutToneValues));
  });
  it("button styles", () => {
    expect(members(buttonStyleValues)).toEqual(members(vButtonStyleValues));
  });
  it("button variants", () => {
    expect(members(buttonVariantValues)).toEqual(members(vButtonVariantValues));
  });
  it("button alignments", () => {
    expect(members(buttonAlignmentValues)).toEqual(
      members(vButtonAlignmentValues),
    );
  });
  it("button widths", () => {
    expect(members(buttonWidthValues)).toEqual(members(vButtonWidthValues));
  });
  it("image width modes", () => {
    expect(members(imageWidthModeValues)).toEqual(
      members(vImageWidthModeValues),
    );
  });
  it("image alignments", () => {
    expect(members(imageAlignmentValues)).toEqual(
      members(vImageAlignmentValues),
    );
  });
  it("event header object fits", () => {
    expect(members(eventHeaderObjectFitValues)).toEqual(
      members(vEventHeaderObjectFitValues),
    );
  });
  it("event header modes", () => {
    expect(members(eventHeaderModeValues)).toEqual(
      members(vEventHeaderModeValues),
    );
  });
  it("event header image positions", () => {
    expect(members(eventHeaderImagePositionValues)).toEqual(
      members(vEventHeaderImagePositionValues),
    );
  });
  it("attendee-details densities", () => {
    expect(members(attendeeDetailsDensityValues)).toEqual(
      members(vAttendeeDetailsDensityValues),
    );
  });
  it("block spacing options", () => {
    expect(members(blockSpacingValues)).toEqual(members(vBlockSpacingValues));
  });
  it("dynamic block kinds", () => {
    expect(members(dynamicBlockKinds)).toEqual(members(vDynamicBlockKinds));
  });
});
