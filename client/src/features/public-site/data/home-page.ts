import { homePageSchema } from "@/shared/lib";
import document from "./home-page.json";
import sponsors from "./sponsors.json";

export const homePageDocument = {
  ...document,
  sections: document.sections.map(section => section.blockType === "sponsors"
    ? { ...section, items: sponsors }
    : section),
};

export const homePageDefinition = { key: "home", schema: homePageSchema };
const staticHomePage = homePageSchema.parse(homePageDocument);
export const staticHomeSponsorItems = staticHomePage.sponsors.items;
export const homePageContent = {
  ...staticHomePage,
  sponsors: {
    ...staticHomePage.sponsors,
    items: staticHomeSponsorItems.toSorted((a, b) =>
      a.alt.replace(/ Logo$/, "").localeCompare(b.alt.replace(/ Logo$/, ""), "en")),
  },
};
