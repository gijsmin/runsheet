import { useEffect, useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import type { EventDateRow } from "@/features/attendees/hooks/use-attendee-detail";
import { formatEventDate } from "@/features/attendees/lib/format-event-date";
import { useTheme } from "@/theme/theme-provider";
import { Button } from "@/ui/button";
import { ListRow } from "@/ui/list-row";
import { SearchField } from "@/ui/search-field";
import { SelectField } from "@/ui/select-field";
import { RunsheetSheet } from "@/ui/sheet";
import { Stepper } from "@/ui/stepper";
import { AppText } from "@/ui/text";
import type { CatalogItem } from "../item.types";
import {
  defaultAssignDateId,
  itemAvailability,
} from "../lib/item-availability";
import { ItemMarker } from "./item-marker";

type AddItemSheetProps = {
  visible: boolean;
  onClose: () => void;
  catalog: readonly CatalogItem[];
  attendee: { guestlistId: string | null; eventDateIds: readonly string[] };
  dates: readonly EventDateRow[];
  timezone: string;
  onSubmit: (
    item: CatalogItem,
    eventDateId: string | null,
    quantity: number,
  ) => void;
};

const SEARCHABLE_FROM = 8;
const MAX_QUANTITY = 250;

/**
 * Pick an item, then a quantity (and a date, if the item is date-scoped).
 *
 * An item the attendee can't have is shown greyed with the reason rather than
 * hidden: "why isn't the wristband here?" is a question the operator will
 * otherwise ask a manager.
 */
export const AddItemSheet = ({
  visible,
  onClose,
  catalog,
  attendee,
  dates,
  timezone,
  onSubmit,
}: AddItemSheetProps) => {
  const { theme } = useTheme();
  const [search, setSearch] = useState("");
  const [picked, setPicked] = useState<CatalogItem | null>(null);
  const [eventDateId, setEventDateId] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    if (!visible) return;
    setSearch("");
    setPicked(null);
    setEventDateId(null);
    setQuantity(1);
  }, [visible]);

  const pickedAvailability = picked ? itemAvailability(picked, attendee) : null;
  const usableDateIds =
    pickedAvailability?.assignable === true ? pickedAvailability.dateIds : [];
  const needsDate =
    pickedAvailability?.assignable === true && pickedAvailability.requiresDate;
  const ready = picked !== null && (!needsDate || eventDateId !== null);

  const dateLabel = (id: string): string => {
    const date = dates.find((candidate) => candidate.id === id);
    if (!date) return id;
    return date.name ?? formatEventDate(date.startsAt, timezone);
  };

  const term = search.trim().toLowerCase();
  const visibleItems = term
    ? catalog.filter((item) => item.name.toLowerCase().includes(term))
    : catalog;

  return (
    <RunsheetSheet
      footer={
        picked ? (
          <Button
            disabled={!ready}
            label={`Add ${quantity} ${picked.name}`}
            onPress={() =>
              onSubmit(picked, needsDate ? eventDateId : null, quantity)
            }
          />
        ) : undefined
      }
      onClose={onClose}
      title={picked ? picked.name : "Add an item"}
      visible={visible}
    >
      <ScrollView keyboardShouldPersistTaps="handled">
        <View style={{ padding: theme.layout.screenInsetH }}>
          {picked ? (
            <View style={styles.detail}>
              {needsDate ? (
                <View>
                  <AppText color="secondaryText" variant="caption">
                    Event date
                  </AppText>
                  <SelectField
                    accessibilityLabel="Event date"
                    mode="single"
                    onChange={setEventDateId}
                    options={usableDateIds.map((id) => ({
                      value: id,
                      label: dateLabel(id),
                    }))}
                    placeholder="Choose a date"
                    title="Event date"
                    value={eventDateId}
                  />
                </View>
              ) : null}

              <View style={styles.quantityRow}>
                <AppText variant="listPrimary">Quantity</AppText>
                <Stepper
                  accessibilityLabel={`quantity of ${picked.name}`}
                  max={MAX_QUANTITY}
                  min={1}
                  onChange={setQuantity}
                  value={quantity}
                />
              </View>

              <Button
                label="Choose a different item"
                onPress={() => setPicked(null)}
                variant="ghost"
              />
            </View>
          ) : (
            <>
              {catalog.length >= SEARCHABLE_FROM ? (
                <View style={styles.search}>
                  <SearchField
                    accessibilityLabel="Search items"
                    onChangeText={setSearch}
                    placeholder="Search items"
                    value={search}
                  />
                </View>
              ) : null}

              {visibleItems.map((item, index) => {
                const availability = itemAvailability(item, attendee);
                return (
                  <ListRow
                    key={item.id}
                    left={<ItemMarker color={item.color} />}
                    separator={index < visibleItems.length - 1}
                    title={item.name}
                    {...(availability.assignable
                      ? {
                          onPress: () => {
                            setPicked(item);
                            setEventDateId(
                              availability.requiresDate
                                ? defaultAssignDateId(
                                    availability.dateIds,
                                    dates,
                                    new Date(),
                                  )
                                : null,
                            );
                          },
                          subtitle: item.category.toLowerCase(),
                        }
                      : {
                          disabled: true,
                          subtitle: availability.reason,
                        })}
                  />
                );
              })}

              {visibleItems.length === 0 ? (
                <View style={styles.empty}>
                  <AppText color="secondaryText" variant="caption">
                    No items match that search.
                  </AppText>
                </View>
              ) : null}
            </>
          )}
        </View>
      </ScrollView>
    </RunsheetSheet>
  );
};

const styles = StyleSheet.create({
  detail: { gap: 20 },
  empty: { paddingVertical: 20 },
  quantityRow: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
  },
  search: { marginBottom: 12 },
});
