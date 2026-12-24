import type { ImageMetadata } from "astro";
import type { CampusKey } from "./campus-maps";
import deborahPowe from "../assets/images/pastordeborahpowe.png";
import bryanAndRashidaPowe from "../assets/images/bryan-rashida-powe.png";
import benjaminAndGretaSmith from "../assets/images/pastor_benjamin_greta_smith.jpg";
import lamarAndYenekaMills from "../assets/images/pastorlamaryeneka.jpg";
import worship from "../assets/images/media-strip.png";
import baptism from "../assets/images/testimonial.png";
import teaching from "../assets/images/PastorBryan.jpg";
import family from "../assets/images/locations/family.webp";
import aerial from "../assets/images/locations/cypress-ridge.webp";
import waterfront from "../assets/images/locations/waterfront.webp";
import park from "../assets/images/locations/vinoy-park.webp";
import tampaMap from "../assets/images/locations/tampa-map.webp";
import wesleyMap from "../assets/images/locations/wesley-map.webp";

import tampaKeys from "../assets/images/locations/placeholders/tampa-keys.webp";
import tampaRiver from "../assets/images/locations/placeholders/tampa-river.webp";
import tampaCoffee from "../assets/images/locations/placeholders/tampa-coffee.webp";
import tampaRehearsal from "../assets/images/locations/placeholders/tampa-rehearsal.webp";
import wesleyOaks from "../assets/images/locations/placeholders/wesley-oaks.webp";
import wesleyStudy from "../assets/images/locations/placeholders/wesley-study.webp";
import wesleyChairs from "../assets/images/locations/placeholders/wesley-chairs.webp";
import wesleyCypress from "../assets/images/locations/placeholders/wesley-cypress.webp";
import stPeteMarina from "../assets/images/locations/placeholders/st-pete-marina.webp";
import stPetePicnic from "../assets/images/locations/placeholders/st-pete-picnic.webp";
import stPetePalms from "../assets/images/locations/placeholders/st-pete-palms.webp";
import stPeteGuitar from "../assets/images/locations/placeholders/st-pete-guitar.webp";

// Artwork for each campus page: the static hero, map and gallery photos. It
// stands in while the matching CMS media field is blank. Text and layout come
// from the CMS alone.
export interface CampusArtwork {
  hero: ImageMetadata;
  heroFocus: string;
  heroScale?: number;
  map?: ImageMetadata;
  gallery: { image: ImageMetadata; caption: string; focus?: string }[];
}

export const campusArtwork = {
  tp: {
    hero: worship,
    heroFocus: "78% 15%",
    map: tampaMap,
    gallery: [
      { image: worship, focus: "12% 24%", caption: "Sunday worship · 9:00 AM & 11:00 AM" },
      { image: teaching, focus: "50% 22%", caption: "Getting into God’s Word together" },
      { image: baptism, focus: "50% 35%", caption: "Baptism & community celebration" },
      { image: family, caption: "Family at Revealing Truth" },
      { image: tampaKeys, caption: "At the keys" },
      { image: tampaRiver, caption: "Morning on the riverwalk" },
      { image: tampaCoffee, caption: "Coffee at the welcome table" },
      { image: tampaRehearsal, caption: "Before rehearsal" },
    ],
  },
  wc: {
    hero: baptism,
    heroFocus: "60% 35%",
    map: wesleyMap,
    gallery: [
      { image: baptism, focus: "50% 35%", caption: "Baptism at Revealing Truth" },
      {
        image: aerial,
        caption: "Cypress Ridge Boulevard from above · Esri World Imagery",
      },
      { image: teaching, focus: "50% 24%", caption: "Teaching at Revealing Truth" },
      { image: worship, focus: "78% 22%", caption: "Worship at Revealing Truth" },
      { image: wesleyOaks, caption: "A walk beneath the live oaks" },
      { image: wesleyStudy, caption: "A quiet moment in the Word" },
      { image: wesleyChairs, caption: "Getting the room ready" },
      { image: wesleyCypress, caption: "Cypress reflections" },
    ],
  },
  sp: {
    hero: waterfront,
    heroFocus: "50% 50%",
    heroScale: 1.07,
    gallery: [
      {
        image: waterfront,
        caption: "Downtown waterfront · Rishabh Tatiraju · CC BY-SA 4.0 · cropped",
      },
      { image: baptism, focus: "50% 35%", caption: "Baptism at Revealing Truth" },
      {
        image: park,
        caption: "Vinoy Park · Calmuziclover · CC BY 2.0 · cropped",
      },
      { image: worship, focus: "18% 24%", caption: "Worship at Revealing Truth" },
      { image: stPeteMarina, caption: "Morning at the marina" },
      { image: stPetePicnic, caption: "Lunch in the park" },
      { image: stPetePalms, caption: "Palms along the waterfront" },
      { image: stPeteGuitar, caption: "Acoustic guitar in the park" },
    ],
  },
} satisfies Record<CampusKey, CampusArtwork>;

// Bundled leader photos. They stand in while a leader's CMS photo is blank.
// They are keyed by the leader entry's id (set in seed/seed.json), so renaming
// a leader in the CMS keeps the photo. A leader created in the admin needs an
// uploaded photo.
export const leaderPhotos: Partial<
  Record<string, { image: ImageMetadata; alt: string; focus?: string }>
> = {
  "leader-deborah-powe": {
    image: deborahPowe,
    alt: "Pastor Deborah H. Powe speaking at a pulpit",
  },
  "leader-bryan-rashida-powe": {
    image: bryanAndRashidaPowe,
    alt: "Pastors Bryan and Rashida Powe",
  },
  "leader-benjamin-greta-smith": {
    image: benjaminAndGretaSmith,
    alt: "Pastors Benjamin and Greta Smith",
    focus: "50% 25%",
  },
  "leader-lamar-yeneka-mills": {
    image: lamarAndYenekaMills,
    alt: "Pastors Lamar and Yeneka Mills",
    focus: "50% 12%",
  },
};
