import type { Recipe } from "./schema.ts";
const recipes: Recipe[] = [
  {
    name: "Media",
    variants: {
      "Shape=Default": {
        name: "Media",
        width: 624,
        height: 416,
        image: "src/assets/images/PastorBryan.jpg",
      },
      "Shape=Rounded": {
        name: "Media",
        width: 624,
        height: 416,
        image: "src/assets/images/PastorBryan.jpg",
        radius: "border-radius-2",
      },
    },
  },
  {
    name: "Milestone",
    root: {
      name: "Milestone",
      width: 558,
      row: true,
      align: "CENTER",
      gap: "size-500",
      pad: [24, 0],
      border: "border-subtle",
      children: [
        {
          name: "Value",
          text: "1991",
          style: "Display",
          size: 49,
          color: "text-brand",
          italic: true,
        },
        {
          name: "Note",
          text: "Founded in Tampa, FL by Pastors Greg & Deborah Powe.",
          style: "Field",
          size: 14,
          color: "text-main",
          width: 220,
          line: 1.55,
        },
      ],
    },
  },
  {
    name: "Citation",
    root: {
      name: "Citation",
      width: 558,
      row: true,
      gap: "size-400",
      children: [
        {
          name: "Reference",
          text: "Jeremiah 33:6",
          style: "Heading",
          size: 15,
          weight: 800,
          color: "text-strong",
          tracking: 0.05,
        },
        {
          name: "Summary",
          text: "Peace, Prosperity, Security, Stability, Health, Healing and Truth",
          style: "Body",
          size: 15,
          color: "text-strong",
          width: "fill",
          line: 1.6,
        },
      ],
    },
  },
  {
    name: "Statement",
    variants: {
      "Align=Left": {
        name: "Statement",
        width: 558,
        children: [
          {
            name: "Statement",
            text: "To reveal Christ so people experience a new life of peace and truth, discover their divine design, and be equipped to advance God’s Kingdom.",
            style: "Heading",
            size: 40,
            accents: ["new life of peace and truth,"],
            color: "text-main",
            width: "fill",
          },
        ],
      },
      "Align=Center": {
        name: "Statement",
        width: 1120,
        align: "CENTER",
        gap: 12,
        children: [
          {
            name: "Statement",
            text: "At RTC Tampa, we gather to worship, get into the Word, and encourage one another as we follow Jesus.",
            style: "Heading",
            size: 40,
            accents: ["worship,"],
            accentColor: "text-brand",
            color: "text-strong",
            width: "fill",
          },
        ],
      },
    },
  },
  {
    name: "MenuToggle",
    variants: {
      "State=Collapsed": {
        name: "MenuToggle",
        width: 44,
        height: 44,
        align: "CENTER",
        justify: "CENTER",
        children: [
          {
            name: "Stepped Bars",
            width: 20,
            height: 14,
            svg: '<svg viewBox="0 0 20 14"><path d="M0 1h20M6 7h14M11 13h9" stroke="currentColor" stroke-width="2"/></svg>',
          },
        ],
      },
      "State=Expanded": {
        name: "MenuToggle",
        width: 44,
        height: 44,
        align: "CENTER",
        justify: "CENTER",
        children: [
          {
            name: "Close Bars",
            width: 20,
            height: 14,
            svg: '<svg viewBox="0 0 20 14"><path d="m3 1 14 12M17 1 3 13" stroke="currentColor" stroke-width="2"/></svg>',
          },
        ],
      },
    },
  },
];
export default recipes;
