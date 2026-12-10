import type { Locale, Localized } from "./types.ts";

export const person = {
  name: "Sebastian Ahlman",
  email: "hawaiilive@outlook.com",
  github: "https://github.com/Hawaii66",
  hawaiidev: "https://hawaiidev.sh",
  personal: "https://sebastianahlman.se",
} as const;

/** Phone number for the CV PDF only. Do not render this in HTML. */
export const pdfOnly = {
  phone: "+46 70 545 31 10",
} as const;

export const intro: Localized = {
  en: "First-year M.Sc. student in Industrial Engineering and Management @ LiU | Fullstack developer",
  sv: "År 1 civilingenjör industriell ekonomi @ LiU | Fullstackutvecklare",
};

export const hero: Localized = {
  en: "First-year M.Sc. student in Industrial Engineering and Management @ LiU",
  sv: "År 1 civilingenjör industriell ekonomi @ LiU",
};

export const roleLine: Localized = {
  en: "Fullstack developer",
  sv: "Fullstackutvecklare",
};

export const builds: Localized = {
  en: "I build",
  sv: "Jag bygger",
};

export const description: Localized = intro;

export const portraitAlt: Localized = {
  en: "Illustrated portrait of Sebastian Ahlman at a desk",
  sv: "Illustrerat porträtt av Sebastian Ahlman vid ett skrivbord",
};

export const about: Localized = {
  en: "I build fullstack products, from the interface to the data behind them. I study industrial engineering and management at Linköping University, and Lumo is in production.",
  sv: "Jag bygger fullstackprodukter, från gränssnittet till datan bakom. Jag läser industriell ekonomi vid Linköpings universitet, och Lumo är i produktion.",
};

export const education = [
  {
    place: {
      en: "Linköping University",
      sv: "Linköpings universitet",
    },
    detail: {
      en: "Industrial Engineering and Management, 2026–2031. Five-year programme in engineering, management, and economics.",
      sv: "Industriell ekonomi, 2026–2031. Femårigt program i teknik, management och ekonomi.",
    },
  },
  {
    place: {
      en: "Nyköpings Enskilda Gymnasium",
      sv: "Nyköpings Enskilda Gymnasium",
    },
    detail: {
      en: "Naturvetenskapsprogrammet, 2021–2024. Vänskapspriset. Graduation project on AI and ethics.",
      sv: "Naturvetenskapsprogrammet, 2021–2024. Vänskapspriset. Gymnasiearbete om AI och etik.",
    },
  },
] as const;

export const lookingFor: Localized = {
  en: "Part-time work of about 10–20 hours a week, summer jobs, and internships. Linköping or remote during term, with Nyköping preferred in summer. Fullstack and mobile roles across a whole product.",
  sv: "Deltid på omkring 10–20 timmar i veckan, sommarjobb och praktik. Linköping eller distans under terminen, med Nyköping i första hand på sommaren. Fullstack och mobil, över hela produkten.",
};

export const outside: Localized = {
  en: "Board games, water skiing in the summer, sailing, and 3D printing.",
  sv: "Brädspel, vattenskidor på sommaren, segling och 3D-printing.",
};

export const outsideBadges = [
  { label: { en: "Board games", sv: "Brädspel" }, icon: "🎲" },
  { label: { en: "Water skiing", sv: "Vattenskidor" }, icon: "🎿" },
  { label: { en: "Sailing", sv: "Segling" }, icon: "⛵" },
  {
    label: { en: "3D printing", sv: "3D-printing" },
    image: "/beyond/bambu-a1.png",
    imageAlt: {
      en: "Bambu Lab A1 3D printer",
      sv: "Bambu Lab A1 3D-skrivare",
    },
  },
  { label: { en: "B licence", sv: "B-körkort" }, icon: "🚗" },
  { label: { en: "Drone pilot", sv: "Drönare" }, icon: "🚁" },
  { label: { en: "Boat licence", sv: "Förarintyg" }, icon: "🚢" },
  { label: { en: "Sailing leadership", sv: "Seglingsledarintyg" }, icon: "🏅" },
] as const;

export const certificates = [
  { mark: "🚗", label: { en: "B licence", sv: "B-körkort" } },
  { mark: "🚁", label: { en: "Drone pilot", sv: "Drönare" } },
  { mark: "🚢", label: { en: "Boat licence", sv: "Förarintyg" } },
  { mark: "⛵", label: { en: "Sailing leadership", sv: "Seglingsledarintyg" } },
] as const;

export const quote = {
  text: "I choose a lazy person to do a hard job. Because a lazy person will find an easy way to do it.",
  attribution: "Bill Gates",
} as const;

export const loveOfGame = "For the love of the game";

export const galleryLabel: Localized = {
  en: "Displate gallery",
  sv: "Displate-galleri",
};

export const displates = [
  {
    src: "/beyond/displate-1.jpg",
    alt: {
      en: "Displate: there are 10 types of people in the world",
      sv: "Displate: there are 10 types of people in the world",
    },
  },
  {
    src: "/beyond/displate-2.jpg",
    alt: {
      en: "Displate: eat sleep code repeat",
      sv: "Displate: eat sleep code repeat",
    },
  },
  {
    src: "/beyond/displate-3.jpg",
    alt: { en: "Displate artwork 3", sv: "Displate-verk 3" },
  },
  {
    src: "/beyond/displate-4.jpg",
    alt: { en: "Displate artwork 4", sv: "Displate-verk 4" },
  },
  {
    src: "/beyond/displate-5.jpg",
    alt: { en: "Displate artwork 5", sv: "Displate-verk 5" },
  },
] as const;

export const languages = [
  { name: { en: "Swedish", sv: "Svenska" }, level: { en: "native", sv: "modersmål" } },
  { name: { en: "English", sv: "Engelska" }, level: { en: "fluent", sv: "flytande" } },
] as const;

export function educationFor(locale: Locale) {
  return education.map((item) => ({
    place: item.place[locale],
    detail: item.detail[locale],
  }));
}

export function outsideBadgesFor(locale: Locale) {
  return outsideBadges.map((badge) => ({
    label: badge.label[locale],
    icon: "icon" in badge ? badge.icon : undefined,
    image: "image" in badge ? badge.image : undefined,
    imageAlt: "imageAlt" in badge ? badge.imageAlt[locale] : undefined,
  }));
}

export function certificatesFor(locale: Locale) {
  return certificates.map((item) => ({
    mark: item.mark,
    label: item.label[locale],
  }));
}

export function languagesFor(locale: Locale) {
  return languages.map((item) => ({
    name: item.name[locale],
    level: item.level[locale],
  }));
}

export function displatesFor(locale: Locale) {
  return displates.map((item) => ({
    src: item.src,
    alt: item.alt[locale],
  }));
}
