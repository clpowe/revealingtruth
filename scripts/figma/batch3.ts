import type { Recipe } from "./schema.ts";
const recipes: Recipe[] = [
  {
    name: "ListA",
    root: {
      name: "ListA",
      width: 1310,
      border: "border-subtle",
      children: [
        {
          name: "Tampa",
          instance: "ListAItem",
          width: "fill",
          props: {
            Index: "tp",
            Title: "TAMPA",
            Metadata:
              "Sun 9:00 & 11:00AM\n5201 N. Armenia Ave. Tampa, FL 33603",
          },
        },
        {
          name: "Wesley Chapel",
          instance: "ListAItem",
          width: "fill",
          props: {
            Index: "wc",
            Title: "WESLEY CHAPEL",
            Metadata:
              "Sun 9:00 & 11:00AM\n5201 N. Armenia Ave. Tampa, FL 33603",
          },
        },
      ],
    },
  },
  {
    name: "ListB",
    root: {
      name: "ListB",
      width: 1310,
      children: [
        {
          name: "Entry 1",
          accents: ["why"],
          instance: "ListBItem",
          props: {
            Title: "We ask why",
            Description:
              "Because where purpose is unknown, abuse is inevitable.",
          },
          width: "fill",
        },
        {
          name: "Entry 2",
          accents: ["Truth"],
          instance: "ListBItem",
          props: {
            Title: "Truth sets us free",
            Description: "The accent can sit anywhere in the heading.",
          },
          width: "fill",
        },
      ],
    },
  },
  {
    name: "ListC",
    variants: {
      "State=Default": {
        name: "ListC",
        width: 1246,
        children: [
          {
            name: "Sun, Sep 27",
            instance: "ListCItem",
            width: "fill",
            props: {
              Date: "Sun, Sep 27",
              Label: "Better Together, part 3 of 3",
              Title: "The Power of Agreement",
              Speaker: "Pastor Rashida Powe",
              State: "Default",
            },
          },
          {
            name: "Wed, Sep 23",
            instance: "ListCItem",
            width: "fill",
            props: {
              Date: "Wed, Sep 23",
              Label: "Wednesday night",
              Title: "Valuable Wednesday Night",
              Speaker: "Pastor Deborah Powe",
              State: "Current",
            },
          },
          {
            name: "Sun, Sep 20",
            instance: "ListCItem",
            width: "fill",
            props: {
              Date: "Sun, Sep 20",
              Label: "Message",
              Title: "One Body",
              Speaker: "",
              State: "Default",
            },
          },
        ],
      },
      "State=Current": {
        name: "ListC",
        width: 1246,
        children: [
          {
            name: "Sun, Sep 27",
            instance: "ListCItem",
            width: "fill",
            props: {
              Date: "Sun, Sep 27",
              Label: "Better Together, part 3 of 3",
              Title: "The Power of Agreement",
              Speaker: "Pastor Rashida Powe",
              State: "Default",
            },
          },
          {
            name: "Wed, Sep 23",
            instance: "ListCItem",
            width: "fill",
            props: {
              Date: "Wed, Sep 23",
              Label: "Wednesday night",
              Title: "Valuable Wednesday Night",
              Speaker: "Pastor Deborah Powe",
              State: "Current",
            },
          },
          {
            name: "Sun, Sep 20",
            instance: "ListCItem",
            width: "fill",
            props: {
              Date: "Sun, Sep 20",
              Label: "Message",
              Title: "One Body",
              Speaker: "",
              State: "Default",
            },
          },
        ],
      },
    },
  },
  {
    name: "MediaStrip",
    root: {
      name: "MediaStrip",
      width: 1440,
      height: 480,
      bg: "background-dark",
      children: [
        {
          name: "Media",
          instance: "Media",
          width: "fill",
          height: 480,
          image: "src/assets/images/media-strip.png",
        },
      ],
    },
  },
  {
    name: "Testimony",
    root: {
      name: "Testimony",
      width: 1440,
      height: 688,
      dark: true,
      bg: "background-dark",
      children: [
        {
          name: "Quote",
          text: "“We are Revealing Truth Church—where lives are changed, communities are impacted, and Christ is put on display through the Simple Truth of God’s Word.”",
          style: "Tag",
          size: 32,
          color: "text-on-media",
          width: 768,
        },
        {
          name: "Logo",
          svg: "src/assets/logo/revealing-truth-logo.svg",
          width: 100,
        },
      ],
      image: "src/assets/images/testimonial.png",
      align: "CENTER",
      justify: "CENTER",
      gap: 20,
    },
  },
];
export default recipes;
