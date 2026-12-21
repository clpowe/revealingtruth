import type { Spec } from "./schema.ts";

export function panel(empty: boolean): Spec {
  const arrow = (name: string, value: string): Spec => ({
    name,
    instance: "Button",
    props: {
      Type: "outline",
      Shape: "circle",
      "Show icon": false,
      "Show arrow": true,
      Arrow: value,
    },
  });
  const item = (
    name: string,
    weekday: string,
    day: string,
    label: string,
    title: string,
    meta: string,
    playing = false,
  ): Spec => ({
    name,
    row: true,
    gap: 16,
    pad: [16, 0],
    width: "fill",
    border: "border-subtle",
    edge: "top",
    align: "CENTER",
    children: [
      {
        name: `${name}Date`,
        width: 72,
        height: 72,
        radius: 4,
        bg: playing ? "background-accent" : "border-subtle",
        align: "CENTER",
        justify: "CENTER",
        children: [
          {
            name: "Weekday",
            text: weekday,
            style: "Button",
            size: 14,
            weight: 700,
            line: 1,
            color: playing ? "text-on-accent" : "text-high-contrast",
          },
          {
            name: "Day",
            text: day,
            style: "Heading",
            size: 40,
            weight: 800,
            line: 1,
            color: playing ? "text-on-accent" : "text-high-contrast",
          },
        ],
      },
      {
        name: `${name}Message`,
        width: "fill",
        gap: 2,
        children: [
          {
            name: `${name}Label`,
            text: label,
            italic: true,
            size: 17,
            line: 1.2,
            color: "text-brand",
          },
          {
            name: `${name}Title`,
            text: title,
            style: "Heading",
            size: 22,
            weight: 600,
            line: 1.2,
            color: "text-high-contrast",
          },
          {
            name: `${name}Meta`,
            text: meta,
            style: "Field",
            size: 15,
            line: 1.2,
            color: "text-main",
          },
        ],
      },
    ],
  });
  return {
    name: "WeekPanel",
    width: 558,
    bg: "background-main",
    border: "border-subtle",
    edge: "all",
    radius: 12,
    pad: 24,
    gap: 24,
    children: [
      {
        name: "PanelHeader",
        width: "fill",
        gap: 12,
        children: [
          { name: "Kicker", instance: "Tag", props: { Label: "week of" } },
          {
            name: "WeekTitle",
            text: empty ? "DEC 27, 2026" : "AUG 30, 2026",
            style: "Heading",
            size: 22,
            weight: 800,
            line: 0.95,
            color: "text-high-contrast",
          },
          {
            name: "WeekNavigation",
            row: true,
            gap: 12,
            children: [arrow("PreviousWeek", "←"), arrow("NextWeek", "→")],
          },
        ],
      },
      ...(empty
        ? [
            {
              name: "EmptyMessage",
              text: "No services streamed this week.",
              style: "Field" as const,
              size: 15,
              line: 1.75,
              color: "text-main",
            },
          ]
        : [
            {
              name: "ServiceList",
              width: "fill" as const,
              children: [
                item(
                  "Sunday",
                  "SUN",
                  "30",
                  "Message",
                  "Content in All Things",
                  "Pastor Rashida Powe",
                ),
                item(
                  "Wednesday",
                  "WED",
                  "2",
                  "Wednesday night",
                  "Valuable Wednesday Night",
                  "Playing · Pastor Deborah Powe",
                  true,
                ),
              ],
            },
          ]),
    ],
  };
}
