import type { Recipe, Spec } from "./schema.ts";
import { panel } from "./panel.ts";
const recipes: Recipe[] = [
  {
    name: "SiteHeader",
    variants: {
      "State=Overlay": {
        name: "SiteHeader",
        width: 1310,
        children: [
          {
            name: "HeaderBar",
            row: true,
            justify: "SPACE_BETWEEN",
            pad: [28, 64],
            children: [
              {
                name: "ChurchLogo",
                svg: "src/assets/logo/revealing-truth-logo.svg",
                width: 100,
                height: 48,
              },
              {
                name: "MenuToggle",
                instance: "MenuToggle",
                props: { State: "Collapsed" },
              },
            ],
            width: "fill",
          },
        ],
        dark: true,
        bg: "clr-neutral-800",
      },
      "State=Static": {
        name: "SiteHeader",
        width: 1310,
        dark: true,
        bg: "clr-neutral-1000",
        children: [
          {
            name: "HeaderBar",
            row: true,
            justify: "SPACE_BETWEEN",
            pad: [28, 64],
            children: [
              {
                name: "ChurchLogo",
                svg: "src/assets/logo/revealing-truth-logo.svg",
                width: 100,
                height: 48,
              },
              {
                name: "MenuToggle",
                instance: "MenuToggle",
                props: { State: "Collapsed" },
              },
            ],
            width: "fill",
          },
        ],
      },
      "State=Open": {
        name: "SiteHeader",
        width: 1310,
        bg: "background-main",
        radius: 24,
        pad: 32,
        children: [
          {
            name: "MenuClose",
            instance: "MenuToggle",
            props: { State: "Expanded" },
          },
          {
            name: "NavigationGroups",
            row: true,
            gap: 48,
            width: "fill",
            children: [
              {
                name: "New Here",
                children: [
                  {
                    name: "NewHereHeading",
                    text: "New Here",
                    style: "Heading",
                  },
                  { name: "Home", text: "Home" },
                  { name: "About Us", text: "About Us" },
                ],
                gap: 12,
              },
              {
                name: "Locations",
                children: [
                  {
                    name: "LocationsHeading",
                    text: "Locations",
                    style: "Heading",
                  },
                  { name: "StPetersburg", text: "St. Petersburg" },
                  { name: "Tampa", text: "Tampa" },
                  { name: "WesleyChapel", text: "Wesley Chapel" },
                ],
                gap: 12,
              },
              {
                name: "Ministries",
                children: [
                  {
                    name: "MinistriesHeading",
                    text: "Ministries",
                    style: "Heading",
                  },
                  { name: "KidsStudents", text: "Kids & Students" },
                  { name: "Kids", text: "Creative Kids" },
                  { name: "Students", text: "RTC Students" },
                  { name: "CreativeCollective", text: "Creative Collective" },
                  {
                    name: "OutreachGlobal",
                    text: "Outreach & Global Missions",
                  },
                ],
                gap: 12,
              },
              {
                name: "Watch",
                children: [
                  { name: "WatchHeading", text: "Watch", style: "Heading" },
                  { name: "WatchLive", text: "Watch Live" },
                  { name: "Sermons", text: "Sermons" },
                ],
                gap: 12,
              },
            ],
            justify: "SPACE_BETWEEN",
            align: "MIN",
          },
          {
            name: "MenuFooter",
            row: true,
            justify: "SPACE_BETWEEN",
            width: "fill",
            children: [
              {
                name: "PartnerSites",
                text: "Embracing Legacy     Separation Season",
              },
              {
                name: "Give",
                instance: "Button",
                props: { Label: "Give", Type: "accent" },
              },
            ],
          },
        ],
        gap: 32,
      },
    },
  },
  {
    name: "SiteFooter",
    root: {
      name: "SiteFooter",
      width: 1310,
      dark: true,
      bg: "clr-neutral-1000",
      pad: [30, 64],
      children: [
        {
          name: "FooterContent",
          row: true,
          gap: 32,
          justify: "SPACE_BETWEEN",
          width: "fill",
          children: [
            {
              name: "ChurchLogo",
              svg: "src/assets/logo/revealing-truth-logo.svg",
              width: 100,
              height: 48,
            },
            {
              name: "Address",
              text: "5201 N. Armenia Ave, Tampa, FL 33603 · 813-354-1135",
              style: "Field",
              size: 15,
              line: 1.6,
              color: "text-main",
            },
            {
              name: "LegalLinks",
              text: "© 2026 Revealing Truth Ministries  ·  Connect  ·  Privacy",
              style: "Field",
              size: 15,
              line: 1.6,
              color: "text-main",
            },
          ],
        },
      ],
    },
  },
  {
    name: "ConnectWidget",
    variants: {
      "State=Closed": {
        name: "ConnectWidget",
        children: [
          {
            name: "ConnectLauncher",
            row: true,
            gap: 12,
            align: "CENTER",
            dark: true,
            bg: "clr-neutral-1000",
            radius: 999,
            pad: [5, 18],
            children: [
              {
                name: "LiveDot",
                width: 10,
                height: 10,
                radius: 5,
                bg: "background-accent",
                ring: true,
              },
              {
                name: "ConnectButton",
                text: "Connect with us",
                style: "Field",
                size: 15,
                color: "text-on-media",
              },
              {
                name: "MenuToggle",
                instance: "MenuToggle",
                props: { State: "Expanded" },
              },
            ],
          },
        ],
      },
      "State=Open": {
        name: "ConnectWidget",
        width: 416,
        bg: "background-main",
        radius: 12,
        pad: 32,
        children: [
          {
            name: "ConnectClose",
            at: [352, 16],
            instance: "MenuToggle",
            props: { State: "Expanded" },
          },
          { name: "ConnectForm", instance: "ConnectForm", width: 352 },
        ],
        align: "MAX",
        gap: 8,
      },
    },
  },
  {
    name: "WeekGrid",
    root: { name: "WeekGrid", width: 1246, gap: 24, children: calendar() },
  },
  {
    name: "WeekPanel",
    variants: {
      "State=Selected": panel(false),
      "State=Empty": panel(true),
    },
  },
];
export default recipes;
function calendar(): Spec[] {
  const colors = {
    empty: "border-subtle",
    uploaded: "text-main",
    playing: "background-accent",
    special: "text-high-contrast",
  };
  function tile(
    name: string,
    state: keyof typeof colors,
    current = false,
  ): Spec {
    return {
      name,
      width: name.startsWith("Week") ? "fill" : 15,
      height: 17,

      radius: 3,
      bg: colors[state],
      border: state === "playing" ? "text-high-contrast" : undefined,
      align: "CENTER",
      justify: "CENTER",
      children: current
        ? [
            {
              name: "Current week",
              at: [-3, -3],
              width: 21,
              height: 23,
              radius: 6,
              border: "text-high-contrast",
              edge: "all",
            },
          ]
        : state === "special"
          ? [
              {
                name: "Dot",
                width: 5,
                height: 5,
                radius: 3,
                bg: "background-main",
              },
            ]
          : [],
    };
  }
  function service(label: string, sunday: boolean): Spec {
    return {
      name: label,
      width: "fill",
      height: 26,
      row: true,
      gap: 4,
      children: [
        { name: "Row", text: label, size: 15, width: 110, style: "Field" },
        ...Array.from({ length: 53 }, (_, i) =>
          tile(
            "Week " + (i + 1),
            i === 35 && !sunday
              ? "playing"
              : sunday && i === 14
                ? "special"
                : i < 45
                  ? "uploaded"
                  : "empty",
            i === 35,
          ),
        ),
      ],
    };
  }
  return [
    {
      name: "Year",
      width: "fill",
      gap: 4,
      children: [
        service("Sun & special", true),
        service("Wednesday", false),
        {
          name: "Months",
          pad: [4, 0],
          width: "fill",
          row: true,
          gap: 4,
          children: [
            { name: "Offset", width: 110, height: 1 },
            ...[
              "Jan",
              "Feb",
              "Mar",
              "Apr",
              "May",
              "Jun",
              "Jul",
              "Aug",
              "Sep",
              "Oct",
              "Nov",
              "Dec",
            ].map((m): Spec => ({
              name: m,
              text: m,
              width: "fill",
              line: 1.75,
              style: "Field",
              size: 14,
              color: "text-main",
            })),
          ],
        },
      ],
    },
    {
      name: "Legend",
      row: true,
      gap: 32,
      children: [
        "Playing",
        "Uploaded",
        "Special service",
        "Week shown above",
      ].map((name, i): Spec => ({
        name,
        row: true,
        gap: 8,
        children: [
          tile(
            "Example",
            (["playing", "uploaded", "special", "empty"] as const)[i],
            i === 3,
          ),
          {
            name: "Caption",
            text: name,
            style: "Field",
            size: 15,
            color: "text-main",
          },
        ],
      })),
    },
  ];
}
