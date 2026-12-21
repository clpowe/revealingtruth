import type { Recipe, Spec } from "./schema.ts";

const nextIcon =
  '<svg viewBox="0 0 18 18" width="18" height="18" fill="currentColor"><path d="M3 4.04c0-1.13 1.25-1.8 2.2-1.2l7.4 4.96a1.44 1.44 0 0 1 0 2.4l-7.4 4.96c-.95.6-2.2-.07-2.2-1.2zM14 3a1 1 0 0 1 2 0v12a1 1 0 0 1-2 0z"/></svg>';
const theaterIcon =
  '<svg viewBox="0 0 18 18" width="18" height="18" fill="currentColor"><path d="M3 4h12a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2m0 1.75a.25.25 0 0 0-.25.25v6c0 .14.11.25.25.25h12a.25.25 0 0 0 .25-.25V6a.25.25 0 0 0-.25-.25z"/></svg>';
const icon = (name: string, svg: string): Spec => ({
  name,
  svg,
  width: 18,
  color: "text-on-media",
});
const controls = (live = false): Spec => ({
  name: "PlayerControls",
  width: "fill",
  pad: [16, 24],
  gap: 20,
  gradient: true,
  children: [
    ...(!live
      ? [
          {
            name: "Timeline",
            width: "fill" as const,
            height: 4,
            bg: "border-subtle",
            radius: 2,
          },
        ]
      : []),
    {
      name: "ControlBar",
      width: "fill",
      row: true,
      align: "CENTER",
      justify: "SPACE_BETWEEN",
      children: [
        {
          name: "PlaybackControls",
          row: true,
          align: "CENTER",
          gap: 20,
          children: [
            icon(
              live ? "Pause" : "Play",
              live ? "videojs:pauseIcon" : "videojs:playIcon",
            ),
            ...(!live
              ? [
                  icon("Back", "videojs:seekIcon"),
                  icon("Forward", "videojs:seekIcon"),
                ]
              : []),
            icon("Audio", "videojs:volumeHighIcon"),
            {
              name: "Time",
              text: live ? "LIVE" : "0:00 / 0:00",
              style: "Body",
              size: 14,
              color: "text-on-media",
            },
          ],
        },
        {
          name: "DisplayControls",
          row: true,
          align: "CENTER",
          gap: 20,
          children: [
            ...(!live
              ? [
                  {
                    name: "Rate",
                    text: "1×",
                    style: "Button" as const,
                    size: 12,
                    color: "text-on-media",
                  },
                  icon("Next", nextIcon),
                  icon("Theater", theaterIcon),
                ]
              : []),
            icon("Fullscreen", "videojs:fullscreenEnterIcon"),
          ],
        },
      ],
    },
  ],
});
const player = (live = false): Spec => ({
  name: "SermonPlayer",
  width: 558,
  height: 314,
  dark: true,
  bg: "clr-neutral-1000",
  justify: "MAX",
  image: live
    ? "src/assets/images/media-strip.png"
    : "https://i.ytimg.com/vi_webp/s_ns8jEYAzk/maxresdefault.webp",
  children: [controls(live)],
});
const sermon = (
  name: string,
  date: string,
  label: string,
  title: string,
  speaker: string,
  state = "Default",
): Spec => ({
  name,
  instance: "ListCItem",
  width: "fill",
  props: {
    Date: date,
    Label: label,
    Title: title,
    Speaker: speaker,
    State: state,
  },
});
const recipes: Recipe[] = [
  {
    name: "SermonPlayer",
    variants: { "State=Paused": player(), "State=Live": player(true) },
  },
  {
    name: "SermonArchive",
    root: {
      name: "SermonArchive",
      width: 1310,
      pad: [54, 64],
      dark: true,
      bg: "background-dark",
      gap: 24,
      children: [
        {
          name: "ArchiveHeader",
          row: true,
          align: "CENTER",
          justify: "SPACE_BETWEEN",
          width: "fill",
          children: [
            {
              name: "ArchiveStatement",
              row: true,
              align: "CENTER",
              gap: 8,
              children: [
                {
                  name: "ArchiveTag",
                  instance: "Tag",
                  props: { Label: "week by week" },
                },
                {
                  name: "ArchiveTitle",
                  text: "Every Sunday and Wednesday, in order.",
                  style: "Heading",
                  size: 40,
                  weight: 600,
                  line: 1.2,
                  color: "text-main",
                  accents: ["in order."],
                  accentColor: "text-high-contrast",
                },
              ],
            },
            {
              name: "Year2026",
              instance: "Button",
              props: { Label: "2026", Type: "default" },
            },
          ],
        },
        {
          name: "ArchiveMeta",
          text: "2026 · 3 uploads · 2 messages · 1 Wednesday nights · 0 special services",
          style: "Field",
          size: 15,
          color: "text-main",
        },
        { name: "WeekGrid", instance: "WeekGrid", width: 1182, archive: true },
        {
          name: "SeptemberHeading",
          text: "September",
          style: "Heading",
          size: 22,
          weight: 600,
          color: "text-high-contrast",
        },
        {
          name: "SeptemberSermons",
          width: "fill",
          children: [
            sermon(
              "Delightful Sunday",
              "Sun, Sep 6",
              "Message",
              "Delightful Sunday",
              "",
            ),
            sermon(
              "Valuable Wednesday Night",
              "Wed, Sep 2",
              "Wednesday night",
              "Valuable Wednesday Night",
              "Pastor Deborah Powe",
            ),
          ],
        },
        {
          name: "AugustHeading",
          text: "August",
          style: "Heading",
          size: 22,
          weight: 600,
          color: "text-high-contrast",
        },
        {
          name: "AugustSermons",
          width: "fill",
          children: [
            sermon(
              "Content in All Things",
              "Sun, Aug 30",
              "Message",
              "Content in All Things",
              "Pastor Rashida Powe",
              "Current",
            ),
          ],
        },
      ],
    },
  },
];
export default recipes;
