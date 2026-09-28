import { createFileRoute } from "@tanstack/react-router";
import WatchChannel from "@/pages/WatchChannel";
import { languages } from "@/i18n/config";
import { getCountryBySlug } from "@/utils/countrySlug";

const baseUrl = "https://cartotv.com";

export const Route = createFileRoute("/$lang/watch/$country/$channel")({
  head: ({ params }) => {
    const lang = languages.some((item) => item.code === params.lang) ? params.lang : "en";
    const country = getCountryBySlug(params.country);
    const countryName = country?.name ?? params.country.replace(/-/g, " ");
    const channelName = params.channel.replace(/-/g, " ");
    const title = `${channelName} Live TV – ${countryName} | CartoTV`;
    const description = `Watch ${channelName} live from ${countryName}. Stream free ${countryName} television online on CartoTV, with no sign-up required.`;
    const path = `/watch/${params.country}/${params.channel}`;
    const canonical = `${baseUrl}/${lang}${path}`;
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { name: "robots", content: "index, follow, max-image-preview:large" },
        { property: "og:type", content: "website" },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:url", content: canonical },
      ],
      links: [
        { rel: "canonical", href: canonical },
        ...languages.map((item) => ({ rel: "alternate", hrefLang: item.code, href: `${baseUrl}/${item.code}${path}` })),
        { rel: "alternate", hrefLang: "x-default", href: `${baseUrl}/en${path}` },
      ],
    };
  },
  component: WatchChannel,
});
